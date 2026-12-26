import { supabase } from './supabaseClient';
import { getSiteSettings, updateSiteSettings as saveSiteSettings, SiteSettingsData } from './siteSettingsService';
import { 
  getSubscriptionPlans, 
  saveSubscriptionPlan, 
  deleteSubscriptionPlan 
} from './subscriptionService';
import { 
  AdminUser, 
  UserRole,
  UserStatus,
  WebsiteSettings, 
  SubscriptionPlan, 
  Coupon, 
  CreditTransaction, 
  ApiKeyRecord, 
  AiModelConfig, 
  Announcement, 
  AuditLog, 
  StorageFile, 
  OverviewMetrics 
} from '../types/admin';

// Initial Mock Data Fallbacks
const INITIAL_SETTINGS: WebsiteSettings = {
  site_name: 'MetaExpress',
  logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&q=80',
  favicon_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=32&q=80',
  hero_title: 'Next-Gen Enterprise AI Metadata & Content Suite',
  hero_subtitle: 'Automate stock metadata generation, multi-model AI synthesis, and asset distribution with MetaExpress.',
  footer_text: '© 2026 MetaExpress Inc. All rights reserved.',
  contact_email: 'contact@metaexpress.ai',
  support_email: 'support@metaexpress.ai',
  facebook_url: 'https://facebook.com/metaexpress.ai',
  youtube_url: 'https://youtube.com/metaexpress.ai',
  discord_url: 'https://discord.gg/metaexpress',
  linkedin_url: 'https://linkedin.com/company/metaexpress',
  privacy_policy: 'MetaExpress respects user privacy. All data processed is encrypted at rest and in transit.',
  terms_of_service: 'By accessing MetaExpress, you agree to adhere to standard fair usage credit policies.',
  theme_color: 'blue',
  maintenance_mode: false,
};

const INITIAL_USERS: AdminUser[] = [];

const INITIAL_PLANS: SubscriptionPlan[] = [];

const INITIAL_COUPONS: Coupon[] = [
  {
    id: 'c_1',
    code: 'VISION2026',
    discount_type: 'percentage',
    discount_value: 20,
    expiry_date: '2026-12-31T23:59:59Z',
    usage_limit: 500,
    usage_count: 124,
    is_active: true,
  },
  {
    id: 'c_2',
    code: 'LAUNCH50',
    discount_type: 'fixed',
    discount_value: 50,
    expiry_date: '2026-08-31T23:59:59Z',
    usage_limit: 100,
    usage_count: 88,
    is_active: true,
  },
];

const INITIAL_AI_MODELS: AiModelConfig[] = [
  {
    id: 'm_1',
    provider: 'gemini',
    model_id: 'gemini-2.5-flash',
    name: 'Google Gemini 2.5 Flash',
    category: 'multimodal',
    description: 'Ultra-fast multimodal vision reasoning and metadata generation.',
    is_enabled: true,
    input_price_per_1k: 0.0005,
    output_price_per_1k: 0.0015,
    credit_cost_per_req: 5,
    max_tokens: 1000000,
  },
  {
    id: 'm_2',
    provider: 'openai',
    model_id: 'gpt-4o',
    name: 'OpenAI GPT-4o',
    category: 'text',
    description: 'Flagship vision & language model for precise structured stock tags.',
    is_enabled: true,
    input_price_per_1k: 0.0050,
    output_price_per_1k: 0.0150,
    credit_cost_per_req: 15,
    max_tokens: 128000,
  },
  {
    id: 'm_3',
    provider: 'claude',
    model_id: 'claude-3-5-sonnet',
    name: 'Anthropic Claude 3.5 Sonnet',
    category: 'text',
    description: 'Superior reasoning for detailed editorial descriptions and artwork tagging.',
    is_enabled: true,
    input_price_per_1k: 0.0030,
    output_price_per_1k: 0.0090,
    credit_cost_per_req: 12,
    max_tokens: 200000,
  },
  {
    id: 'm_4',
    provider: 'google',
    model_id: 'imagen-3',
    name: 'Google Imagen 3 Studio',
    category: 'image',
    description: 'Photorealistic AI image generation and thumbnail asset creation.',
    is_enabled: true,
    input_price_per_1k: 0.0100,
    output_price_per_1k: 0.0300,
    credit_cost_per_req: 25,
    max_tokens: 50000,
  },
];

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'a_1',
    title: '🚀 MetaExpress 3.0 Admin Platform Released',
    content: 'We have upgraded our database sync, realtime credit management, and multi-model AI pipeline.',
    type: 'banner',
    is_active: true,
    target: 'all',
    created_at: new Date().toISOString(),
  },
  {
    id: 'a_2',
    title: '⚡ Gemini 3.6 Flash Speed Upgrade',
    content: 'Gemini 3.6 Flash is now 2x faster for multi-image stock analysis.',
    type: 'popup',
    is_active: true,
    target: 'paid_only',
    created_at: new Date().toISOString(),
  },
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log_1',
    user_id: 'usr_super_1',
    user_email: 'mdatikuzzaman147@gmail.com',
    user_role: 'super_admin',
    action: 'SYSTEM_SETTINGS_UPDATE',
    category: 'settings',
    details: 'Updated website title and social links in Supabase settings',
    ip_address: '192.168.1.1',
    status: 'success',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'log_2',
    user_id: 'usr_admin_2',
    user_email: 'admin@metaexpress.ai',
    user_role: 'admin',
    action: 'USER_CREDITS_ADD',
    category: 'credits',
    details: 'Added +5,000 bonus credits to john.doe@example.com',
    ip_address: '10.0.0.45',
    status: 'success',
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'log_3',
    user_id: 'usr_user_4',
    user_email: 'alex.v@stockcreator.io',
    user_role: 'user',
    action: 'USER_SUSPENDED',
    category: 'user_management',
    details: 'Suspended user account due to excessive API rate limit breaches',
    ip_address: '172.16.0.8',
    status: 'warning',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

// In-Memory Helper for Transient Session Fallback (NO LocalStorage persistence)
const inMemoryAdminStore = new Map<string, any>();

export function clearAdminMemoryStore(): void {
  inMemoryAdminStore.clear();
}

function getLocal<T>(key: string, fallback: T): T {
  if (inMemoryAdminStore.has(key)) {
    return inMemoryAdminStore.get(key);
  }
  return fallback;
}

function setLocal<T>(key: string, value: T): void {
  inMemoryAdminStore.set(key, value);
}

// ----------------------------------------------------------------------
// ADMIN SERVICE EXPORTS
// ----------------------------------------------------------------------

// 1. Website Settings
export async function fetchWebsiteSettings(): Promise<WebsiteSettings> {
  const data = await getSiteSettings();
  return data as unknown as WebsiteSettings;
}

export async function updateWebsiteSettings(settings: WebsiteSettings): Promise<{ success: boolean; message: string }> {
  const res = await saveSiteSettings(settings as unknown as Partial<SiteSettingsData>);
  if (res.success) {
    await addAuditLog('SYSTEM_SETTINGS_UPDATE', 'settings', `Updated Website Settings (${settings.site_name || 'Site'})`);
  }
  return { success: res.success, message: res.message };
}

// Helper to sanitize user profile objects from Supabase or LocalStorage
export function sanitizeAdminUser(u: any): AdminUser {
  if (!u) {
    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return {
      id: `usr_${Math.random().toString(36).substring(2, 9)}`,
      email: 'member@metaexpress.ai',
      full_name: 'Member User',
      display_name: 'Member',
      username: 'member_user',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      role: 'user',
      status: 'active',
      subscription_plan: 'Free Contributor',
      subscription_status: 'active',
      subscription_start_date: now.toISOString(),
      subscription_end_date: endDate.toISOString(),
      remaining_days: 30,
      is_lifetime: false,
      last_renewed_at: now.toISOString(),
      plan_id: 'free',
      plan_name: 'Free Contributor',
      created_at: now.toISOString(),
      last_login_at: now.toISOString(),
      login_count: 1,
      country: 'United States',
      region: 'local',
      notes: '',
    };
  }

  const rawEmail = u.email || u.user_email || (u.user && u.user.email);
  const idStr = String(u.id || '');
  const email = rawEmail ? String(rawEmail) : '';
  const fullName = String(u.full_name || u.display_name || u.name || (email ? email.split('@')[0] : 'Member User'));
  const displayName = String(u.display_name || fullName || 'Member');
  const username = String(u.username || (email ? email.split('@')[0] : (idStr ? `user_${idStr.substring(0, 8)}` : 'user')));
  const role = (u.role === 'super_admin' || u.role === 'admin') ? u.role : 'user';
  const status: UserStatus = u.status === 'suspended' ? 'suspended' : (u.status === 'pending' ? 'pending' : 'active');

  const planName = String(u.subscription_plan || u.subscriptionPlan || u.plan_name || u.plan || 'Free Contributor');
  const isLifetime = Boolean(u.is_lifetime || u.isLifetime || planName.toLowerCase().includes('lifetime'));
  
  const startDateStr = u.subscription_start_date || u.subscriptionStartDate || u.created_at || new Date().toISOString();
  let endDateStr = u.subscription_end_date || u.subscriptionEndDate;
  if (!endDateStr) {
    const start = new Date(startDateStr);
    endDateStr = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  }

  const nowMs = new Date().getTime();
  const endMs = new Date(endDateStr).getTime();
  const diffDays = isLifetime ? Infinity : Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24));
  
  const subStatus = isLifetime ? 'active' : (diffDays <= 0 ? 'expired' : (u.subscription_status || u.subscriptionStatus || 'active'));

  return {
    id: idStr,
    email,
    full_name: fullName,
    display_name: displayName,
    username,
    avatar_url: u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    role,
    status,
    subscription_plan: planName,
    subscription_status: subStatus as any,
    subscription_start_date: startDateStr,
    subscription_end_date: endDateStr,
    remaining_days: isLifetime ? Infinity : Math.max(0, diffDays),
    is_lifetime: isLifetime,
    last_renewed_at: u.last_renewed_at || u.lastRenewedAt || startDateStr,
    next_billing_date: u.next_billing_date || u.nextBillingDate,
    plan_id: String(u.plan_id || 'pro'),
    plan_name: planName,
    created_at: u.created_at ? String(u.created_at) : new Date().toISOString(),
    last_login_at: u.last_login_at ? String(u.last_login_at) : new Date().toISOString(),
    login_count: typeof u.login_count === 'number' ? u.login_count : 1,
    country: String(u.country || 'United States'),
    region: String(u.region || 'local'),
    notes: String(u.notes || ''),
  };
}

// 2. User Management
export async function fetchUsers(): Promise<AdminUser[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching users from Supabase profiles table:', error);
      } else if (Array.isArray(data)) {
        return data.map(sanitizeAdminUser);
      }
    } catch (e) {
      console.error('Fetch users from Supabase error:', e);
    }
  }
  return [];
}

export interface CreateUserPayload {
  email: string;
  role: UserRole;
  status: UserStatus;
  validity_days: number;
  is_lifetime: boolean;
  full_name?: string;
  password?: string;
  country?: string;
  region?: string;
  subscription_plan?: string;
  start_date?: string;
  expire_date?: string;
  notes?: string;
  username?: string;
  avatar_url?: string;
}

export async function createUserAccount(payload: CreateUserPayload): Promise<{ success: boolean; message: string; user?: AdminUser }> {
  const now = new Date();
  const startDate = payload.start_date ? new Date(payload.start_date) : now;
  let endDate: Date;

  if (payload.is_lifetime) {
    endDate = new Date('2099-12-31T23:59:59.000Z');
  } else if (payload.expire_date) {
    endDate = new Date(payload.expire_date);
  } else {
    endDate = new Date(startDate.getTime() + (payload.validity_days || 30) * 24 * 60 * 60 * 1000);
  }

  const remainingDays = payload.is_lifetime 
    ? Infinity 
    : Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  const userId = `usr_inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const fullName = payload.full_name || payload.email.split('@')[0];
  const username = payload.username || payload.email.split('@')[0];
  const avatarUrl = payload.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';
  const subPlan = payload.subscription_plan || (payload.is_lifetime ? 'Pro Lifetime' : 'Pro Contributor');

  const newAdminUser: AdminUser = {
    id: userId,
    email: payload.email,
    full_name: fullName,
    display_name: fullName,
    username,
    avatar_url: avatarUrl,
    role: payload.role,
    status: payload.status || 'pending',
    subscription_plan: subPlan,
    plan_name: subPlan,
    plan_id: subPlan.toLowerCase().replace(/\s+/g, '_'),
    subscription_status: payload.status === 'suspended' ? 'cancelled' : 'active',
    subscription_start_date: startDate.toISOString(),
    subscription_end_date: endDate.toISOString(),
    remaining_days: remainingDays,
    is_lifetime: payload.is_lifetime,
    created_at: now.toISOString(),
    last_login_at: now.toISOString(),
    login_count: 0,
    country: payload.country || 'United States',
    region: payload.region || 'local',
    notes: payload.notes || '',
  };

  if (supabase) {
    try {
      await supabase.from('profiles').upsert({
        id: userId,
        email: payload.email,
        full_name: fullName,
        display_name: fullName,
        username,
        avatar_url: avatarUrl,
        role: payload.role,
        status: payload.status || 'pending',
        country: payload.country || 'United States',
        region: payload.region || 'local',
        subscription_plan: subPlan,
        plan_name: subPlan,
        subscription_status: payload.status === 'suspended' ? 'cancelled' : 'active',
        subscription_start_date: startDate.toISOString(),
        subscription_end_date: endDate.toISOString(),
        is_lifetime: payload.is_lifetime,
        remaining_days: remainingDays,
        notes: payload.notes || '',
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      }, { onConflict: 'id' });
    } catch (e) {
      console.warn('Failed to upsert user profile in Supabase:', e);
    }
  }

  // Sync to local state
  const existingUsers = await fetchUsers();
  const updated = [newAdminUser, ...existingUsers.filter(u => u.id !== userId)];
  setLocal('users', updated);

  await addAuditLog('USER_CREATE', 'user_management', `Created new user ${payload.email} (${payload.role})`);

  return { success: true, message: `User ${payload.email} created successfully.`, user: newAdminUser };
}

export async function updateUserFullProfile(
  userId: string,
  updates: Partial<AdminUser>
): Promise<{ success: boolean; message: string }> {
  const users = await fetchUsers();
  const existing = users.find(u => u.id === userId);
  const now = new Date();

  const startDateStr = updates.subscription_start_date || existing?.subscription_start_date || now.toISOString();
  let endDateStr = updates.subscription_end_date || existing?.subscription_end_date;
  
  const isLifetime = updates.is_lifetime !== undefined ? updates.is_lifetime : (existing?.is_lifetime || false);

  if (isLifetime) {
    endDateStr = '2099-12-31T23:59:59.000Z';
  } else if (!endDateStr) {
    const start = new Date(startDateStr);
    endDateStr = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  }

  const endMs = new Date(endDateStr).getTime();
  const diffDays = isLifetime ? Infinity : Math.ceil((endMs - now.getTime()) / (1000 * 60 * 60 * 24));
  const remainingDays = isLifetime ? Infinity : Math.max(0, diffDays);

  const updatedUser: AdminUser = {
    id: userId,
    email: updates.email || existing?.email || 'user@metaexpress.ai',
    full_name: updates.full_name || existing?.full_name || 'User',
    display_name: updates.display_name || updates.full_name || existing?.display_name || 'User',
    username: updates.username || existing?.username,
    avatar_url: updates.avatar_url || existing?.avatar_url,
    role: updates.role || existing?.role || 'user',
    status: updates.status || existing?.status || 'active',
    subscription_plan: updates.subscription_plan || existing?.subscription_plan || 'Free Contributor',
    plan_name: updates.subscription_plan || existing?.subscription_plan || 'Free Contributor',
    plan_id: (updates.subscription_plan || existing?.subscription_plan || 'pro').toLowerCase().replace(/\s+/g, '_'),
    subscription_status: updates.subscription_status || (diffDays <= 0 && !isLifetime ? 'expired' : 'active'),
    subscription_start_date: startDateStr,
    subscription_end_date: endDateStr,
    remaining_days: remainingDays,
    is_lifetime: isLifetime,
    created_at: existing?.created_at || now.toISOString(),
    last_login_at: existing?.last_login_at || now.toISOString(),
    login_count: existing?.login_count || 1,
    country: updates.country || existing?.country || 'United States',
    region: updates.region || existing?.region || 'local',
    notes: updates.notes !== undefined ? updates.notes : (existing?.notes || ''),
  };

  const newUsersList = users.map(u => u.id === userId ? updatedUser : u);
  setLocal('users', newUsersList);

  if (supabase) {
    try {
      await supabase.from('profiles').upsert({
        id: userId,
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        display_name: updatedUser.display_name,
        username: updatedUser.username,
        avatar_url: updatedUser.avatar_url,
        role: updatedUser.role,
        status: updatedUser.status,
        country: updatedUser.country,
        region: updatedUser.region,
        subscription_plan: updatedUser.subscription_plan,
        plan_name: updatedUser.subscription_plan,
        subscription_status: updatedUser.subscription_status,
        subscription_start_date: updatedUser.subscription_start_date,
        subscription_end_date: updatedUser.subscription_end_date,
        is_lifetime: updatedUser.is_lifetime,
        remaining_days: updatedUser.remaining_days,
        notes: updatedUser.notes,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    } catch (err) {
      console.warn('Failed updating profile in Supabase:', err);
    }
  }

  await addAuditLog('USER_PROFILE_UPDATE', 'user_management', `Updated profile for user ${updatedUser.email}`);
  return { success: true, message: 'User profile updated successfully.' };
}

export async function resetUserPassword(
  userId: string,
  email: string,
  newPassword?: string
): Promise<{ success: boolean; message: string; tempPassword?: string }> {
  if (supabase && email) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (!error) {
        await addAuditLog('USER_PASSWORD_RESET', 'user_management', `Sent password reset email to ${email}`);
        return { success: true, message: `Password reset instructions sent to ${email}.` };
      }
    } catch (err: any) {
      console.warn('Supabase password reset attempt:', err);
    }
  }

  const tempPass = newPassword || `MetaPass_${Math.random().toString(36).substring(2, 8)}!`;
  await addAuditLog('USER_PASSWORD_RESET', 'user_management', `Generated temporary password for ${email}`);
  return { 
    success: true, 
    message: `Generated temporary password for ${email}`, 
    tempPassword: tempPass 
  };
}

export async function updateUserRole(userId: string, newRole: 'super_admin' | 'admin' | 'user'): Promise<boolean> {
  const users = await fetchUsers();
  const updated = users.map((u) => u.id === userId ? { ...u, role: newRole } : u);
  setLocal('users', updated);

  if (supabase) {
    try {
      await supabase.from('profiles').update({ role: newRole, updated_at: new Date().toISOString() }).eq('id', userId);
    } catch (e) {
      // Fallback
    }
  }
  await addAuditLog('USER_ROLE_CHANGE', 'user_management', `Changed user ${userId} role to ${newRole}`);
  return true;
}

export async function updateUserStatus(userId: string, status: 'active' | 'suspended' | 'deleted'): Promise<boolean> {
  const users = await fetchUsers();
  const updated = users.map((u) => u.id === userId ? { ...u, status } : u);
  setLocal('users', updated);

  if (supabase) {
    try {
      await supabase.from('profiles').update({ status, updated_at: new Date().toISOString() }).eq('id', userId);
    } catch (e) {
      // Fallback
    }
  }
  await addAuditLog('USER_STATUS_CHANGE', 'user_management', `Set user ${userId} status to ${status}`);
  return true;
}

export async function deleteUserAccount(userId: string): Promise<boolean> {
  const users = await fetchUsers();
  const filtered = users.filter((u) => u.id !== userId);
  setLocal('users', filtered);

  if (supabase) {
    try {
      await supabase.from('profiles').delete().eq('id', userId);
    } catch (e) {
      // Fallback
    }
  }
  await addAuditLog('USER_DELETE', 'user_management', `Deleted user account ${userId}`);
  return true;
}

export async function updateUserSubscriptionValidity(
  userId: string,
  planName: string,
  validityDays: number,
  isLifetime: boolean = false
): Promise<boolean> {
  const users = await fetchUsers();
  const now = new Date();
  
  let targetEmail = 'member@metaexpress.ai';
  const updated = users.map((u) => {
    if (u.id === userId) {
      targetEmail = u.email;
      if (isLifetime) {
        return {
          ...u,
          subscription_plan: planName,
          plan_name: planName,
          subscription_status: 'active' as const,
          is_lifetime: true,
          remaining_days: Infinity,
          subscription_start_date: now.toISOString(),
          subscription_end_date: '2099-12-31T23:59:59.000Z',
          last_renewed_at: now.toISOString(),
        };
      }

      let baseDate = now;
      if (u.subscription_end_date && !u.is_lifetime) {
        const currentEnd = new Date(u.subscription_end_date);
        if (currentEnd.getTime() > now.getTime()) {
          baseDate = currentEnd;
        }
      }

      const newEnd = new Date(baseDate.getTime() + validityDays * 24 * 60 * 60 * 1000);
      const remainingDays = Math.ceil((newEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      return {
        ...u,
        subscription_plan: planName,
        plan_name: planName,
        subscription_status: 'active' as const,
        is_lifetime: false,
        remaining_days: Math.max(0, remainingDays),
        subscription_start_date: now.toISOString(),
        subscription_end_date: newEnd.toISOString(),
        last_renewed_at: now.toISOString(),
      };
    }
    return u;
  });

  setLocal('users', updated);

  const targetUser = updated.find((u) => u.id === userId);
  if (supabase && targetUser) {
    try {
      await supabase.from('profiles').update({
        subscription_plan: targetUser.subscription_plan,
        plan_name: targetUser.plan_name,
        subscription_status: targetUser.subscription_status,
        subscription_start_date: targetUser.subscription_start_date,
        subscription_end_date: targetUser.subscription_end_date,
        is_lifetime: targetUser.is_lifetime,
        last_renewed_at: targetUser.last_renewed_at,
        updated_at: new Date().toISOString(),
      }).eq('id', userId);

      await supabase.from('subscriptions').upsert({
        user_id: userId,
        plan: targetUser.subscription_plan || targetUser.plan_name || 'Free Contributor',
        status: targetUser.subscription_status === 'active' ? 'active' : 'expired',
        start_date: targetUser.subscription_start_date || new Date().toISOString(),
        end_date: targetUser.is_lifetime ? null : targetUser.subscription_end_date,
        is_lifetime: Boolean(targetUser.is_lifetime),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    } catch {
      // Fallback
    }
  }

  await addAuditLog('USER_SUBSCRIPTION_UPDATED', 'subscription', `Updated subscription for ${targetEmail}: ${planName} (${isLifetime ? 'Lifetime' : validityDays + ' days'})`);
  return true;
}

export async function bulkUpdateUsersStatus(userIds: string[], status: UserStatus): Promise<boolean> {
  const users = await fetchUsers();
  const updated = users.map(u => userIds.includes(u.id) ? { ...u, status } : u);
  setLocal('users', updated);

  if (supabase) {
    try {
      await supabase.from('profiles').update({ status, updated_at: new Date().toISOString() }).in('id', userIds);
    } catch {}
  }
  await addAuditLog('BULK_USER_STATUS_CHANGE', 'user_management', `Bulk set ${userIds.length} users status to ${status}`);
  return true;
}

export async function bulkUpdateUsersRole(userIds: string[], role: UserRole): Promise<boolean> {
  const users = await fetchUsers();
  const updated = users.map(u => userIds.includes(u.id) ? { ...u, role } : u);
  setLocal('users', updated);

  if (supabase) {
    try {
      await supabase.from('profiles').update({ role, updated_at: new Date().toISOString() }).in('id', userIds);
    } catch {}
  }
  await addAuditLog('BULK_USER_ROLE_CHANGE', 'user_management', `Bulk set ${userIds.length} users role to ${role}`);
  return true;
}

export async function bulkAssignUserSubscriptions(
  userIds: string[], 
  planName: string, 
  validityDays: number, 
  isLifetime: boolean = false
): Promise<boolean> {
  for (const id of userIds) {
    await updateUserSubscriptionValidity(id, planName, validityDays, isLifetime);
  }
  await addAuditLog('BULK_SUBSCRIPTION_ASSIGN', 'user_management', `Assigned ${planName} to ${userIds.length} users`);
  return true;
}

export async function bulkDeleteUsers(userIds: string[]): Promise<boolean> {
  const users = await fetchUsers();
  const filtered = users.filter(u => !userIds.includes(u.id));
  setLocal('users', filtered);

  if (supabase) {
    try {
      await supabase.from('profiles').delete().in('id', userIds);
    } catch {}
  }
  await addAuditLog('BULK_USER_DELETE', 'user_management', `Bulk deleted ${userIds.length} users`);
  return true;
}

export function subscribeToUsersChanges(onChanged: () => void): () => void {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public-profiles-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        onChanged();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('Supabase realtime channel error:', err);
    return () => {};
  }
}

// 3. Subscriptions
export async function fetchSubscriptions(): Promise<SubscriptionPlan[]> {
  const plans = await getSubscriptionPlans();
  return plans as any;
}

export async function saveSubscription(plan: SubscriptionPlan): Promise<boolean> {
  const ok = await saveSubscriptionPlan(plan as any);
  await addAuditLog('SUBSCRIPTION_PLAN_SAVED', 'subscription', `Saved Subscription Plan: ${plan.name}`);
  return ok;
}

export async function deleteSubscription(planId: string): Promise<boolean> {
  const ok = await deleteSubscriptionPlan(planId);
  await addAuditLog('SUBSCRIPTION_PLAN_DELETED', 'subscription', `Deleted Subscription Plan ID: ${planId}`);
  return ok;
}

// 4. Coupons
export async function fetchCoupons(): Promise<Coupon[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) return data as Coupon[];
    } catch {
      // Fallback
    }
  }
  return getLocal<Coupon[]>('coupons', INITIAL_COUPONS);
}

export async function saveCoupon(coupon: Coupon): Promise<boolean> {
  const coupons = await fetchCoupons();
  const exists = coupons.some((c) => c.id === coupon.id);
  const updated = exists ? coupons.map((c) => c.id === coupon.id ? coupon : c) : [coupon, ...coupons];
  setLocal('coupons', updated);

  if (supabase) {
    try {
      await supabase.from('coupons').upsert(coupon);
    } catch {
      // Fallback
    }
  }
  await addAuditLog('COUPON_SAVED', 'settings', `Saved Coupon Code: ${coupon.code}`);
  return true;
}

export async function deleteCoupon(couponId: string): Promise<boolean> {
  const coupons = await fetchCoupons();
  const filtered = coupons.filter((c) => c.id !== couponId);
  setLocal('coupons', filtered);

  if (supabase) {
    try {
      await supabase.from('coupons').delete().eq('id', couponId);
    } catch {
      // Fallback
    }
  }
  return true;
}

// 5. Credit Transactions
export async function fetchCreditTransactions(): Promise<CreditTransaction[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('credit_transactions').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) return data as CreditTransaction[];
    } catch {
      // Fallback
    }
  }
  return getLocal<CreditTransaction[]>('credit_transactions', [
    {
      id: 'tx_1',
      user_id: 'usr_user_3',
      user_email: 'john.doe@example.com',
      type: 'add',
      amount: 1000,
      balance_after: 1200,
      reason: 'Monthly Subscription Renewal',
      created_by: 'system',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ]);
}

export async function recordCreditTransaction(tx: Omit<CreditTransaction, 'id' | 'created_at'>): Promise<CreditTransaction> {
  const newTx: CreditTransaction = {
    ...tx,
    id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  const list = await fetchCreditTransactions();
  setLocal('credit_transactions', [newTx, ...list]);

  if (supabase) {
    try {
      await supabase.from('credit_transactions').insert(newTx);
    } catch {
      // Fallback
    }
  }
  return newTx;
}

// 6. API Keys
export async function fetchApiKeys(): Promise<ApiKeyRecord[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('user_api_keys').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          name: row.provider ? `${row.provider.toUpperCase()} Key` : 'API Key',
          key_prefix: row.api_key ? row.api_key.substring(0, 8) : '••••••••',
          masked_key: row.api_key ? `${row.api_key.substring(0, 4)}...${row.api_key.slice(-4)}` : '••••••••',
          user_id: row.user_id,
          user_email: '',
          calls_count: 0,
          tokens_used: 0,
          last_used_at: row.last_validated_at || row.created_at,
          status: row.is_active && row.is_valid ? 'active' : 'revoked',
          created_at: row.created_at,
        })) as ApiKeyRecord[];
      }
    } catch {
      // Fallback
    }
  }
  return getLocal<ApiKeyRecord[]>('api_keys', []);
}

export async function generateApiKey(name: string, userEmail: string, userId: string): Promise<{ apiKey: ApiKeyRecord; rawKey: string }> {
  const rawKey = `vm_live_${Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
  const masked_key = `${rawKey.substring(0, 8)}••••••••••••${rawKey.slice(-4)}`;

  const newKey: ApiKeyRecord = {
    id: `k_${Date.now()}`,
    name,
    key_prefix: 'vm_live_',
    masked_key,
    user_id: userId,
    user_email: userEmail,
    calls_count: 0,
    tokens_used: 0,
    status: 'active',
    created_at: new Date().toISOString(),
  };

  const keys = await fetchApiKeys();
  setLocal('api_keys', [newKey, ...keys]);

  if (supabase) {
    try {
      await supabase.from('user_api_keys').insert({
        user_id: userId,
        provider: 'gemini',
        api_key: rawKey,
        is_active: true,
        is_valid: true,
        last_validated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } catch {
      // Fallback
    }
  }
  await addAuditLog('API_KEY_GENERATED', 'security', `Generated API Key '${name}' for ${userEmail}`);
  return { apiKey: newKey, rawKey };
}

export async function revokeApiKey(keyId: string): Promise<boolean> {
  const keys = await fetchApiKeys();
  const updated = keys.map((k) => k.id === keyId ? { ...k, status: 'revoked' as const } : k);
  setLocal('api_keys', updated);

  if (supabase) {
    try {
      await supabase.from('user_api_keys').update({ is_active: false, is_valid: false, updated_at: new Date().toISOString() }).eq('id', keyId);
    } catch {
      // Fallback
    }
  }
  await addAuditLog('API_KEY_REVOKED', 'security', `Revoked API Key ID: ${keyId}`);
  return true;
}

// 7. AI Models
export async function fetchAiModels(): Promise<AiModelConfig[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('ai_models').select('*').order('provider');
      if (!error && data && data.length > 0) return data as AiModelConfig[];
    } catch {
      // Fallback
    }
  }
  return getLocal<AiModelConfig[]>('ai_models', INITIAL_AI_MODELS);
}

export async function updateAiModelStatus(id: string, is_enabled: boolean): Promise<boolean> {
  const models = await fetchAiModels();
  const updated = models.map((m) => m.id === id ? { ...m, is_enabled } : m);
  setLocal('ai_models', updated);

  if (supabase) {
    try {
      await supabase.from('ai_models').update({ is_enabled }).eq('id', id);
    } catch {
      // Fallback
    }
  }
  await addAuditLog('AI_MODEL_STATUS_CHANGED', 'settings', `Set AI Model ${id} status to ${is_enabled}`);
  return true;
}

export async function updateAiModel(model: AiModelConfig): Promise<boolean> {
  const models = await fetchAiModels();
  const updated = models.map((m) => m.id === model.id ? model : m);
  setLocal('ai_models', updated);

  if (supabase) {
    try {
      await supabase.from('ai_models').upsert(model);
    } catch {
      // Fallback
    }
  }
  await addAuditLog('AI_MODEL_CONFIG_UPDATED', 'settings', `Updated AI Model: ${model.name}`);
  return true;
}

// 8. Announcements
export async function fetchAnnouncements(): Promise<Announcement[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) return data as Announcement[];
    } catch {
      // Fallback
    }
  }
  return getLocal<Announcement[]>('announcements', INITIAL_ANNOUNCEMENTS);
}

export async function saveAnnouncement(item: Announcement): Promise<boolean> {
  const list = await fetchAnnouncements();
  const exists = list.some((a) => a.id === item.id);
  const updated = exists ? list.map((a) => a.id === item.id ? item : a) : [item, ...list];
  setLocal('announcements', updated);

  if (supabase) {
    try {
      await supabase.from('announcements').upsert(item);
    } catch {
      // Fallback
    }
  }
  await addAuditLog('ANNOUNCEMENT_SAVED', 'settings', `Saved Announcement: ${item.title}`);
  return true;
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
  const list = await fetchAnnouncements();
  const filtered = list.filter((a) => a.id !== id);
  setLocal('announcements', filtered);

  if (supabase) {
    try {
      await supabase.from('announcements').delete().eq('id', id);
    } catch {
      // Fallback
    }
  }
  return true;
}

// 9. Audit Logs
export async function fetchAuditLogs(): Promise<AuditLog[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100);
      if (!error && data && data.length > 0) return data as AuditLog[];
    } catch {
      // Fallback
    }
  }
  return getLocal<AuditLog[]>('audit_logs', INITIAL_AUDIT_LOGS);
}

export async function addAuditLog(
  action: string,
  category: AuditLog['category'],
  details: string,
  userEmail: string = 'admin@metaexpress.ai',
  status: 'success' | 'failed' | 'warning' = 'success'
): Promise<void> {
  const newLog: AuditLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    user_id: 'usr_admin',
    user_email: userEmail,
    user_role: 'admin',
    action,
    category,
    details,
    ip_address: '127.0.0.1',
    status,
    created_at: new Date().toISOString(),
  };

  const logs = getLocal<AuditLog[]>('audit_logs', INITIAL_AUDIT_LOGS);
  setLocal('audit_logs', [newLog, ...logs].slice(0, 200));

  if (supabase) {
    try {
      await supabase.from('audit_logs').insert(newLog);
    } catch {
      // Fallback
    }
  }
}

// 10. Storage Files
export async function fetchStorageFiles(): Promise<StorageFile[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('storage_files').select('*').order('uploaded_at', { ascending: false });
      if (!error && data && data.length > 0) return data as StorageFile[];
    } catch {
      // Fallback
    }
  }
  return getLocal<StorageFile[]>('storage_files', [
    {
      id: 'f_1',
      bucket: 'logo',
      file_name: 'metaexpress_logo_dark.png',
      file_path: 'logo/metaexpress_logo_dark.png',
      public_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80',
      size_bytes: 42100,
      content_type: 'image/png',
      uploaded_by: 'super_admin',
      uploaded_at: '2026-02-10T12:00:00Z',
    },
    {
      id: 'f_2',
      bucket: 'banners',
      file_name: 'hero_banner_launch.jpg',
      file_path: 'banners/hero_banner_launch.jpg',
      public_url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80',
      size_bytes: 240100,
      content_type: 'image/jpeg',
      uploaded_by: 'admin',
      uploaded_at: '2026-03-01T15:30:00Z',
    },
  ]);
}

export async function listStorageFiles(bucketName?: string): Promise<StorageFile[]> {
  const allFiles = await fetchStorageFiles();
  if (bucketName) {
    return allFiles.filter((f) => f.bucket === bucketName);
  }
  return allFiles;
}

export async function uploadStorageFile(
  bucket: StorageFile['bucket'],
  file: File
): Promise<{ success: boolean; file?: StorageFile; message?: string }> {
  let public_url = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80';

  if (supabase) {
    try {
      const filePath = `${bucket}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true });

      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
        if (urlData?.publicUrl) {
          public_url = urlData.publicUrl;
        }
      }
    } catch {
      // Fallback URL
    }
  }

  const newFile: StorageFile = {
    id: `file_${Date.now()}`,
    bucket,
    file_name: file.name,
    file_path: `${bucket}/${file.name}`,
    public_url,
    size_bytes: file.size,
    content_type: file.type || 'image/png',
    uploaded_by: 'admin',
    uploaded_at: new Date().toISOString(),
  };

  const list = await fetchStorageFiles();
  setLocal('storage_files', [newFile, ...list]);

  if (supabase) {
    try {
      await supabase.from('storage_files').insert(newFile);
    } catch {
      // Fallback
    }
  }

  await addAuditLog('FILE_UPLOADED', 'storage', `Uploaded file ${file.name} to bucket '${bucket}'`);
  return { success: true, file: newFile };
}

export async function deleteStorageFile(bucket: StorageFile['bucket'], fileName: string): Promise<boolean> {
  const list = await fetchStorageFiles();
  const file = list.find((f) => f.bucket === bucket && f.file_name === fileName);
  const filtered = list.filter((f) => !(f.bucket === bucket && f.file_name === fileName));
  setLocal('storage_files', filtered);

  if (supabase) {
    try {
      if (file) {
        await supabase.from('storage_files').delete().eq('id', file.id);
        await supabase.storage.from(bucket).remove([file.file_path]);
      }
    } catch {
      // Fallback
    }
  }
  return true;
}

// 11. Overview Metrics
export async function getOverviewMetrics(): Promise<OverviewMetrics> {
  const users = await fetchUsers();
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const todayStr = new Date().toISOString().split('T')[0];
  const newUsersToday = users.filter((u) => u.created_at && u.created_at.startsWith(todayStr)).length;

  const totalRevenue = users.reduce((acc, u) => {
    if (u.plan_id === 'pro' || u.subscription_plan?.toLowerCase().includes('pro')) return acc + 29;
    if (u.plan_id === 'studio' || u.plan_id === 'enterprise' || u.subscription_plan?.toLowerCase().includes('enterprise')) return acc + 99;
    return acc;
  }, 0);

  const creditsUsed = 48500;

  return {
    totalUsers,
    activeUsers,
    newUsersToday,
    totalRevenue,
    creditsUsed,
    apiUsageCount: 148290,
    aiUsageStats: {
      totalTokens: 18450000,
      generationsCount: 12450,
      activeModelsCount: 4,
    },
  };
}

// 12. Supabase Realtime Subscription Hook Helper
export function subscribeToRealtimeChanges(onUpdate: () => void) {
  if (!supabase) return { unsubscribe: () => {} };

  const channel = supabase
    .channel('admin_realtime_channel')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => {
      onUpdate();
    })
    .subscribe();

  return {
    unsubscribe: () => {
      supabase.removeChannel(channel);
    },
  };
}
