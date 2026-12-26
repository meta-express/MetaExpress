import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, UserStatus, AdminUser } from '../types/admin';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';
import { signInWithGoogle, signOutUser, subscribeToAuthChanges, syncProfileToDatabase } from '../lib/supabaseAuth';
import { clearMemoryApiKeys } from '../utils/apiKeyManager';

interface AuthContextType {
  currentUser: AdminUser | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  signInWithGoogleAuth: () => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  updateCurrentUserProfile: (profile: Partial<AdminUser>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Sync Supabase Auth session & auto-create profile row in public.profiles
  useEffect(() => {
    let isMounted = true;

    const { unsubscribe } = subscribeToAuthChanges(async (userProfile: UserProfile | null, session) => {
      if (!isMounted) return;

      if (userProfile && session && session.user) {
        // Fetch real role, status and profile details directly from public.profiles table in Supabase
        let role: UserRole = 'user';
        let status: UserStatus = 'active';
        let dbUser: Partial<AdminUser> = {};
        let subData: any = null;

        if (supabase) {
          const userEmail = session.user.email || userProfile.email || '';
          const fullName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || userProfile.fullName || (userEmail ? userEmail.split('@')[0] : 'Member');
          const avatarUrl = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || userProfile.avatarUrl || '';
          const defaultUsername = userEmail ? userEmail.split('@')[0] : `user_${session.user.id.substring(0, 8)}`;

          // 1. Fetch/create user subscription safely
          try {
            const { data: fetchedSub } = await supabase
              .from('subscriptions')
              .select('*')
              .eq('user_id', session.user.id)
              .maybeSingle();

            if (fetchedSub) {
              subData = fetchedSub;
            } else {
              const defaultSubPayload = {
                user_id: session.user.id,
                plan: 'Free Contributor',
                status: 'active',
                start_date: new Date().toISOString(),
                end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                is_lifetime: false,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };
              subData = defaultSubPayload;
            }
          } catch (subErr) {
            console.warn('Subscription fetch notice:', subErr);
          }

          // 2. Fetch/create profile from public.profiles table safely
          try {
            const { data: existingById } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();

            if (existingById) {
              role = (existingById.role as UserRole) || 'user';
              status = (existingById.status as UserStatus) || 'active';
              dbUser = { ...existingById, role, status };

              // Synchronize real Google profile metadata if missing or updated
              const syncPayload: Record<string, any> = {};
              if (userEmail && existingById.email !== userEmail) syncPayload.email = userEmail;
              if (avatarUrl && existingById.avatar_url !== avatarUrl) syncPayload.avatar_url = avatarUrl;
              if (fullName && existingById.full_name !== fullName) syncPayload.full_name = fullName;
              if (!existingById.username) syncPayload.username = defaultUsername;

              if (Object.keys(syncPayload).length > 0) {
                syncPayload.updated_at = new Date().toISOString();
                try {
                  await supabase.from('profiles').update(syncPayload).eq('id', session.user.id);
                } catch (updateErr) {
                  console.warn('Profile sync notice:', updateErr);
                }
                dbUser = { ...dbUser, ...syncPayload };
              }
            } else {
              // New user Google login - auto insert profile
              const defaultProfile = {
                id: session.user.id,
                email: userEmail,
                full_name: fullName,
                display_name: fullName,
                username: defaultUsername,
                avatar_url: avatarUrl,
                role: 'user' as UserRole,
                status: 'active' as UserStatus,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                login_count: 1,
              };

              try {
                await supabase.from('profiles').upsert(defaultProfile, { onConflict: 'id' });
              } catch (upsertErr) {
                console.warn('Profile upsert notice:', upsertErr);
              }
              dbUser = defaultProfile;
              role = 'user';
              status = 'active';
            }
          } catch (profileErr) {
            console.warn('Profile fetch notice:', profileErr);
          }
        }

        // Only allow active users with verified profile role
        if (dbUser && dbUser.status === 'suspended') {
          setCurrentUser(null);
          setIsLoading(false);
          return;
        }

        const now = new Date();
        const defaultEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

        const planName = subData?.plan || dbUser.subscription_plan || dbUser.plan_name || 'Free Contributor';
        const isLifetime = Boolean(subData?.is_lifetime ?? dbUser.is_lifetime);
        const startDate = subData?.start_date || dbUser.subscription_start_date || dbUser.created_at || now.toISOString();
        const endDate = subData?.end_date || dbUser.subscription_end_date || defaultEndDate;
        
        // Calculate remaining_days dynamically from end_date (Requirement 7)
        const diffDays = isLifetime ? Infinity : Math.ceil((new Date(endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const subStatus = subData?.status || (isLifetime ? 'active' : (diffDays <= 0 ? 'expired' : (dbUser.subscription_status || 'active')));

        const mappedAdmin: AdminUser = {
          id: session.user.id,
          email: session.user.email || userProfile.email,
          full_name: userProfile.fullName || 'MetaExpress User',
          display_name: userProfile.displayName || 'User',
          avatar_url: userProfile.avatarUrl,
          role,
          status,
          subscription_plan: planName,
          subscription_status: subStatus as any,
          subscription_start_date: startDate,
          subscription_end_date: endDate,
          remaining_days: isLifetime ? Infinity : Math.max(0, diffDays),
          is_lifetime: isLifetime,
          last_renewed_at: dbUser.last_renewed_at || startDate,
          next_billing_date: dbUser.next_billing_date,
          plan_id: dbUser.plan_id || 'free',
          plan_name: planName,
          created_at: dbUser.created_at || now.toISOString(),
          login_count: (dbUser.login_count ?? 0) + 1,
        };

        setCurrentUser(mappedAdmin);
      } else {
        // No session exists - Guest mode (strictly null currentUser)
        setCurrentUser(null);
      }

      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogleAuth = async () => {
    return await signInWithGoogle();
  };

  const logout = async () => {
    await signOutUser();
    clearMemoryApiKeys();
    setCurrentUser(null);
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {}
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
      window.location.href = '/';
    }
  };

  const updateCurrentUserProfile = async (profileUpdate: Partial<AdminUser>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...profileUpdate };
    setCurrentUser(updated);

    if (supabase) {
      await supabase.from('profiles').update(profileUpdate).eq('id', currentUser.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || 'user',
        isAuthenticated: Boolean(currentUser),
        isLoading,
        signInWithGoogleAuth,
        logout,
        updateCurrentUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
