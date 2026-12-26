import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';
import { UserProfile } from '../types';
import { clearMemoryApiKeys, fetchUserApiKeysFromSupabase } from '../utils/apiKeyManager';

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: UserProfile;
  session?: Session | null;
  requiresVerification?: boolean;
}

export interface UserDbData {
  profile: Record<string, any> | null;
  subscription: Record<string, any> | null;
  usage: Record<string, any> | null;
}

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

// Fetch user profile, subscription, and usage from database
export async function fetchUserDataFromDatabase(userId: string): Promise<UserDbData> {
  if (!supabase) return { profile: null, subscription: null, usage: null };

  try {
    const [pRes, sRes, uRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('subscriptions').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_usage').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    return {
      profile: pRes.data || null,
      subscription: sRes.data || null,
      usage: uRes.data || null,
    };
  } catch (err) {
    console.warn('Note: Error querying user tables in Supabase:', err);
    return { profile: null, subscription: null, usage: null };
  }
}

// Convert Supabase User + DB Records to MetaExpress UserProfile type
export function mapSupabaseToUserProfile(
  sbUser: SupabaseUser,
  dbData?: UserDbData | null
): UserProfile {
  const meta = sbUser.user_metadata || {};
  const profile = dbData?.profile;
  const sub = dbData?.subscription;
  const usage = dbData?.usage;

  const emailPrefix = sbUser.email ? sbUser.email.split('@')[0] : 'user';
  const fullName = profile?.full_name || meta.full_name || meta.name || emailPrefix || 'MetaExpress User';
  const displayName = profile?.display_name || meta.display_name || meta.full_name || meta.name || emailPrefix || 'Contributor';

  // Google avatar url is usually in meta.avatar_url or meta.picture
  const avatarUrl = profile?.avatar_url || meta.avatar_url || meta.picture || DEFAULT_AVATAR;

  // Generate username automatically if not present
  const defaultUsername = `user_${sbUser.id.substring(0, 8)}`;
  const username = profile?.username || meta.username || defaultUsername;

  // Subscription calculation from public.subscriptions
  const isLifetime = Boolean(sub?.is_lifetime ?? profile?.is_lifetime);
  const startDate = sub?.start_date || profile?.subscription_start_date || sbUser.created_at || new Date().toISOString();
  const endDate = sub?.end_date || profile?.subscription_end_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  // Dynamically calculate remainingDays from end_date (Requirement 7)
  let remainingDays = 30;
  if (isLifetime) {
    remainingDays = 9999;
  } else if (endDate) {
    const endMs = new Date(endDate).getTime();
    const nowMs = Date.now();
    remainingDays = Math.max(0, Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24)));
  }

  const planName = sub?.plan || profile?.subscription_plan || meta.plan || 'Free Contributor';
  const subStatus = sub?.status || profile?.subscription_status || (remainingDays > 0 ? 'active' : 'expired');

  return {
    id: sbUser.id,
    email: sbUser.email || profile?.email || 'user@example.com',
    fullName,
    displayName,
    username,
    avatarUrl,
    plan: planName,
    subscriptionPlan: planName,
    subscriptionStatus: subStatus as any,
    subscriptionStartDate: startDate,
    subscriptionEndDate: endDate,
    remainingDays,
    isLifetime,
    contributorRole: sub?.contributor_role || meta.contributor_role || 'Contributor',
    contributorType: profile?.contributor_type || meta.contributor_type || 'AI Content Creator',
    country: profile?.country || meta.country || 'Global',
    bio: profile?.bio || meta.bio || 'MetaExpress Contributor',
    isEmailVerified: Boolean(sbUser.email_confirmed_at || sbUser.confirmed_at),
    marketplaces: profile?.marketplaces || meta.marketplaces || ['Adobe Stock', 'Shutterstock', 'Freepik'],
    accountType: sub?.account_type || meta.account_type || 'Individual Contributor',
    monthlyGenerationsUsed: usage?.monthly_generations_used ?? 0,
    monthlyGenerationsLimit: usage?.monthly_generations_limit ?? 2500,
    aiTokensUsed: usage?.ai_tokens_used ?? 0,
    savedPresetsCount: usage?.saved_presets_count ?? 0,
    joinedDate: sbUser.created_at ? new Date(sbUser.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    totalMetadataGenerated: usage?.total_metadata_generated ?? 0,
  };
}

// Check if username is already taken
export async function checkUsernameExists(username: string): Promise<boolean> {
  if (!supabase || !username) return false;
  try {
    const { data } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', username.trim())
      .maybeSingle();
    return Boolean(data);
  } catch {
    return false;
  }
}

// Helper to convert raw technical errors into clear user-friendly error messages
export function formatAuthError(error: any): string {
  if (!error) return 'An unexpected authentication error occurred.';
  const msg = typeof error === 'string' ? error : (error.message || error.error_description || error.msg || String(error));
  const lower = msg.toLowerCase();

  if (lower.includes('rate limit') || lower.includes('too many requests') || error?.status === 429) {
    return 'Too many authentication requests. Please wait a moment before trying again.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('fetch failed')) {
    console.warn('Supabase Network/Fetch Notice:', error);
    return 'Unable to connect to Supabase database. Please check your internet connection or verify that your Supabase Project URL and API Key are active.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google Sign In is not enabled in your Supabase Dashboard. Please enable the Google provider under Authentication > Providers in Supabase.';
  }

  return msg;
}

// Google OAuth Authentication
export async function signInWithGoogle(): Promise<AuthResponse> {
  if (!supabase) {
    return { success: false, message: 'Supabase client is not initialized.' };
  }

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      console.error('Supabase Google OAuth error:', error);
      return { success: false, message: formatAuthError(error) };
    }

    return { success: true, message: 'Redirecting to Google Sign In...' };
  } catch (err: any) {
    console.error('Supabase Google OAuth exception:', err);
    return { success: false, message: formatAuthError(err) };
  }
}

// 5. Sign Out User
export async function signOutUser(): Promise<{ success: boolean; message: string }> {
  try {
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch (err: any) {
    console.warn('Supabase sign out notice:', err);
  }

  // WIPE all in-memory user API keys & state
  clearMemoryApiKeys();

  // WIPE browser storage completely
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (e) {
    console.warn('Storage clearing error:', e);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('metaexpress-logout'));
  }

  return { success: true, message: 'Successfully signed out.' };
}

// 6. Upsert User Profile to Supabase `profiles` table (Only user-editable profile fields)
export async function syncProfileToDatabase(profile: UserProfile): Promise<boolean> {
  if (!supabase) return false;

  try {
    const payload = {
      id: profile.id,
      email: profile.email,
      full_name: profile.fullName,
      display_name: profile.displayName,
      username: profile.username,
      avatar_url: profile.avatarUrl,
      contributor_type: profile.contributorType,
      country: profile.country,
      bio: profile.bio,
      marketplaces: profile.marketplaces,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.warn('Note: Profile database sync error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}

// 7. Upload Avatar Image to Supabase Storage `avatars` bucket
export async function uploadAvatarImage(userId: string, file: File): Promise<{ success: boolean; url?: string; message?: string }> {
  if (!supabase) {
    return { success: false, message: 'Supabase client not available.' };
  }

  try {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `${userId}/avatar_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      return { 
        success: false, 
        message: `Storage upload error: ${uploadError.message}` 
      };
    }

    const { data: publicUrlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    return {
      success: true,
      url: publicUrlData.publicUrl,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Avatar upload failed.' };
  }
}

// 8. Subscribe to Session Changes (Persist & Sync session across tabs)
export function subscribeToAuthChanges(callback: (user: UserProfile | null, session: Session | null) => void) {
  if (!supabase) {
    clearMemoryApiKeys();
    callback(null, null);
    return { unsubscribe: () => {} };
  }

  const handleSession = async (session: Session | null) => {
    if (!session || !session.user) {
      clearMemoryApiKeys();
      callback(null, null);
      return;
    }

    const userId = session.user.id;

    // 1. Session is established!
    // 2. Load API keys, isolated in try-catch so it never interrupts OAuth flow
    try {
      await fetchUserApiKeysFromSupabase(userId);
    } catch (err) {
      console.warn('API keys loading notice during auth:', err);
    }

    // 3. Load user profile and subscription from DB, isolated in try-catch
    let dbData: UserDbData = { profile: null, subscription: null, usage: null };
    try {
      dbData = await fetchUserDataFromDatabase(userId);
    } catch (err) {
      console.warn('User DB data loading notice during auth:', err);
    }

    // 4. Map user profile with fallback
    let mappedUser: UserProfile | null = null;
    try {
      mappedUser = mapSupabaseToUserProfile(session.user, dbData);
    } catch (err) {
      console.warn('Mapping user profile notice:', err);
    }

    if (!mappedUser) {
      const emailPrefix = session.user.email ? session.user.email.split('@')[0] : 'user';
      mappedUser = {
        id: session.user.id,
        email: session.user.email || 'user@example.com',
        fullName: session.user.user_metadata?.full_name || session.user.user_metadata?.name || emailPrefix,
        displayName: session.user.user_metadata?.display_name || session.user.user_metadata?.name || emailPrefix,
        username: `user_${session.user.id.substring(0, 8)}`,
        avatarUrl: session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || DEFAULT_AVATAR,
        plan: 'Free Contributor',
        subscriptionPlan: 'Free Contributor',
        subscriptionStatus: 'active',
        subscriptionStartDate: new Date().toISOString(),
        subscriptionEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        remainingDays: 30,
        isLifetime: false,
        contributorRole: 'Contributor',
        contributorType: 'AI Content Creator',
        country: 'Global',
        bio: 'MetaExpress Contributor',
        isEmailVerified: true,
        marketplaces: ['Adobe Stock', 'Shutterstock', 'Freepik'],
        accountType: 'Individual Contributor',
        monthlyGenerationsUsed: 0,
        monthlyGenerationsLimit: 2500,
        aiTokensUsed: 0,
        savedPresetsCount: 0,
        joinedDate: new Date().toISOString().split('T')[0],
        totalMetadataGenerated: 0,
      };
    }

    callback(mappedUser, session);
  };

  // Check for PKCE code in URL on initialization before initial getSession
  const initializeAuth = async () => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        
        if (code) {
          try {
            // Explicitly exchange authorization code for session first
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);

            // Clean up code from URL to prevent re-exchange issues on refresh
            const cleanUrl = window.location.pathname + window.location.hash;
            window.history.replaceState({}, document.title, cleanUrl || '/');

            if (!error && data?.session) {
              await handleSession(data.session);
              return;
            }
          } catch (codeErr) {
            console.warn('Code exchange notice (may have auto-exchanged):', codeErr);
          }
        }
      }

      // Fetch existing session if no code parameter or after code exchange
      const { data: { session } } = await supabase.auth.getSession();
      await handleSession(session);
    } catch (err) {
      console.warn('Initial session check notice:', err);
      callback(null, null);
    }
  };

  initializeAuth();

  // Listen to Auth State Changes
  const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      clearMemoryApiKeys();
      callback(null, null);
    } else if (session?.user) {
      await handleSession(session);
    }
  });

  return {
    unsubscribe: () => {
      authListener.subscription.unsubscribe();
    },
  };
}
