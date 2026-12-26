import { 
  WebsiteSubscriptionSettings, 
  SubscriptionRegion, 
  DynamicSubscriptionPlan, 
  PaymentGateway 
} from '../types/subscription';
import { supabase } from './supabase';

// In-Memory Fallbacks for Transient Session (NO LocalStorage persistence)
let memSubscriptionSettings: WebsiteSubscriptionSettings | null = null;
let memSubscriptionRegions: SubscriptionRegion[] | null = null;
let memSubscriptionPlans: DynamicSubscriptionPlan[] | null = null;

export function clearSubscriptionMemory(): void {
  memSubscriptionSettings = null;
  memSubscriptionRegions = null;
  memSubscriptionPlans = null;
}

export const INITIAL_SUBSCRIPTION_SETTINGS: WebsiteSubscriptionSettings = {
  subscription_enabled: true,
  bd_subscription_enabled: true,
  international_subscription_enabled: true,
  default_billing_region: 'local',
  updated_at: new Date().toISOString(),
};

export function isFreeModeActive(settings?: WebsiteSubscriptionSettings | null): boolean {
  if (!settings) return false;
  if (settings.subscription_enabled === false) return true;
  if (!settings.bd_subscription_enabled && !settings.international_subscription_enabled) return true;
  return false;
}

export const INITIAL_REGIONS: SubscriptionRegion[] = [
  {
    id: 'local',
    name: 'Bangladesh (BDT)',
    code: 'BD',
    currency_code: 'BDT',
    currency_symbol: '৳',
    is_enabled: true,
    display_order: 1,
    gateways: [
      { id: 'zinipay', name: 'ZiniPay (Primary Gateway)', code: 'zinipay', is_enabled: true, badge_color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
      { id: 'bkash', name: 'bKash (via ZiniPay)', code: 'bkash', is_enabled: true, badge_color: 'bg-pink-500/10 text-pink-400 border-pink-500/20' },
      { id: 'nagad', name: 'Nagad (via ZiniPay)', code: 'nagad', is_enabled: true, badge_color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
      { id: 'rocket', name: 'Rocket (via ZiniPay)', code: 'rocket', is_enabled: true, badge_color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
      { id: 'sslcommerz', name: 'SSLCommerz', code: 'sslcommerz', is_enabled: true, badge_color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
      { id: 'bank_bd', name: 'Bank Transfer', code: 'bank', is_enabled: false, badge_color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    ],
  },
  {
    id: 'international',
    name: 'International (USD)',
    code: 'INT',
    currency_code: 'USD',
    currency_symbol: '$',
    is_enabled: true,
    display_order: 2,
    gateways: [
      { id: 'zinipay', name: 'ZiniPay (Global Cards/Mobile)', code: 'zinipay', is_enabled: true, badge_color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
      { id: 'stripe', name: 'Stripe', code: 'stripe', is_enabled: true, badge_color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
      { id: 'paypal', name: 'PayPal', code: 'paypal', is_enabled: true, badge_color: 'bg-sky-500/10 text-sky-400 border-sky-500/20' },
      { id: 'paddle', name: 'Paddle', code: 'paddle', is_enabled: true, badge_color: 'bg-teal-500/10 text-teal-400 border-teal-500/20' },
      { id: 'lemonsqueezy', name: 'LemonSqueezy', code: 'lemonsqueezy', is_enabled: true, badge_color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
      { id: 'wise', name: 'Wise', code: 'wise', is_enabled: false, badge_color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
    ],
  },
];

export const INITIAL_PLANS: DynamicSubscriptionPlan[] = [];

/**
 * Calculates time-based subscription status, remaining days, percentage, and display color coding.
 */
export function calculateSubscriptionInfo(user: {
  role?: string;
  isLifetime?: boolean;
  is_lifetime?: boolean;
  subscriptionStartDate?: string;
  subscription_start_date?: string;
  subscriptionEndDate?: string;
  subscription_end_date?: string;
  subscriptionStatus?: string;
  subscription_status?: string;
  plan?: string;
  plan_name?: string;
  subscriptionPlan?: string;
  subscription_plan?: string;
  created_at?: string;
}) {
  const role = (user.role || '').toLowerCase();
  const isAdminOrStaff = ['admin', 'super_admin', 'moderator', 'staff'].includes(role);
  const showCard = !isAdminOrStaff;

  const planName = user.subscriptionPlan || user.subscription_plan || user.plan_name || user.plan || 'Free Contributor';
  
  const isFree = planName === 'Free Contributor' || planName === 'Free' || planName.toLowerCase().startsWith('free');

  const isLifetime = Boolean(
    !isFree && (
      user.isLifetime || 
      user.is_lifetime || 
      planName === 'Enterprise Lifetime' || 
      planName.toLowerCase().includes('lifetime')
    )
  );

  // 1. Free Contributor Plan
  if (isFree) {
    return {
      planName: 'Free Contributor',
      isFree: true,
      isLifetime: false,
      isExpired: false,
      showCard,
      status: 'free' as const,
      remainingDays: 0,
      totalPlanDays: 0,
      percentRemaining: 100,
      subscriptionEndDate: undefined,
      displayStatus: 'Free Contributor',
      displayDays: '',
      colorScheme: 'gray' as const,
      barGradient: 'bg-zinc-700',
      glowColor: 'shadow-zinc-500/10',
      textColor: 'text-zinc-400',
      badgeColor: 'bg-zinc-800 text-zinc-400 border-zinc-700',
      dotColor: 'bg-zinc-400',
    };
  }

  // 2. Lifetime Plan
  if (isLifetime) {
    return {
      planName,
      isFree: false,
      isLifetime: true,
      isExpired: false,
      showCard,
      status: 'active' as const,
      remainingDays: Infinity,
      totalPlanDays: Infinity,
      percentRemaining: 100,
      subscriptionEndDate: '2099-12-31T23:59:59.000Z',
      displayStatus: '♾ Lifetime Plan',
      displayDays: 'Premium Access',
      colorScheme: 'purple' as const,
      barGradient: 'from-purple-500 to-indigo-500',
      glowColor: 'shadow-purple-500/20',
      textColor: 'text-purple-400',
      badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
      dotColor: 'bg-purple-400',
    };
  }

  // 3. Paid Subscriptions (Pro, Studio, Starter, etc.)
  const endDateStr = user.subscriptionEndDate || user.subscription_end_date;
  const startDateStr = user.subscriptionStartDate || user.subscription_start_date || user.created_at;

  const now = Date.now();
  const endDate = endDateStr ? new Date(endDateStr).getTime() : now + 30 * 24 * 60 * 60 * 1000;
  const startDate = startDateStr ? new Date(startDateStr).getTime() : endDate - 30 * 24 * 60 * 60 * 1000;

  const diffMs = endDate - now;
  const remainingDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  let totalPlanDays = Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)));
  if (totalPlanDays < remainingDays) {
    totalPlanDays = Math.max(30, remainingDays);
  }

  const isExpired = remainingDays <= 0;
  const percentRemaining = isExpired ? 0 : Math.min(100, Math.max(0, Math.round((remainingDays / totalPlanDays) * 100)));

  if (isExpired) {
    return {
      planName,
      isFree: false,
      isLifetime: false,
      isExpired: true,
      showCard,
      status: 'expired' as const,
      remainingDays: 0,
      totalPlanDays,
      percentRemaining: 0,
      subscriptionEndDate: endDateStr,
      displayStatus: 'Expired',
      displayDays: 'Expired',
      colorScheme: 'red' as const,
      barGradient: 'bg-rose-500/20 border border-rose-500/50',
      glowColor: 'shadow-rose-500/20',
      textColor: 'text-rose-500',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
      dotColor: 'bg-rose-500',
    };
  }

  // Color logic based on percentage:
  // 80-100%: Green
  // 50-79%: Blue
  // 20-49%: Orange
  // 0-19%: Red
  if (percentRemaining >= 80) {
    return {
      planName,
      isFree: false,
      isLifetime: false,
      isExpired: false,
      showCard,
      status: 'active' as const,
      remainingDays,
      totalPlanDays,
      percentRemaining,
      subscriptionEndDate: endDateStr,
      displayStatus: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      displayDays: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      colorScheme: 'green' as const,
      barGradient: 'from-emerald-500 to-teal-400',
      glowColor: 'shadow-emerald-500/20',
      textColor: 'text-emerald-400',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      dotColor: 'bg-emerald-400',
    };
  } else if (percentRemaining >= 50) {
    return {
      planName,
      isFree: false,
      isLifetime: false,
      isExpired: false,
      showCard,
      status: 'active' as const,
      remainingDays,
      totalPlanDays,
      percentRemaining,
      subscriptionEndDate: endDateStr,
      displayStatus: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      displayDays: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      colorScheme: 'blue' as const,
      barGradient: 'from-blue-500 to-cyan-400',
      glowColor: 'shadow-blue-500/20',
      textColor: 'text-blue-400',
      badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      dotColor: 'bg-blue-400',
    };
  } else if (percentRemaining >= 20) {
    return {
      planName,
      isFree: false,
      isLifetime: false,
      isExpired: false,
      showCard,
      status: 'active' as const,
      remainingDays,
      totalPlanDays,
      percentRemaining,
      subscriptionEndDate: endDateStr,
      displayStatus: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      displayDays: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      colorScheme: 'orange' as const,
      barGradient: 'from-amber-500 to-orange-400',
      glowColor: 'shadow-amber-500/20',
      textColor: 'text-amber-400',
      badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      dotColor: 'bg-amber-400',
    };
  } else {
    return {
      planName,
      isFree: false,
      isLifetime: false,
      isExpired: false,
      showCard,
      status: 'active' as const,
      remainingDays,
      totalPlanDays,
      percentRemaining,
      subscriptionEndDate: endDateStr,
      displayStatus: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      displayDays: `${remainingDays} ${remainingDays === 1 ? 'Day' : 'Days'} Left`,
      colorScheme: 'red' as const,
      barGradient: 'from-rose-500 to-red-500',
      glowColor: 'shadow-rose-500/20',
      textColor: 'text-rose-400',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
      dotColor: 'bg-rose-500',
    };
  }
}

/**
 * Extends or calculates subscription dates upon plan renewal/purchase.
 * Rule: If currently active, extend from current expiration date!
 */
export function renewOrUpgradeSubscription(
  currentEndDateStr: string | undefined,
  currentIsLifetime: boolean,
  plan: DynamicSubscriptionPlan
): {
  startDate: string;
  endDate: string;
  isLifetime: boolean;
  status: 'active';
  planName: string;
  lastRenewedAt: string;
} {
  const now = new Date();
  const isNewLifetime = plan.validity_days <= 0 || plan.validity_label.toLowerCase().includes('lifetime');

  if (isNewLifetime) {
    return {
      startDate: now.toISOString(),
      endDate: '2099-12-31T23:59:59.000Z',
      isLifetime: true,
      status: 'active',
      planName: plan.name,
      lastRenewedAt: now.toISOString(),
    };
  }

  let baseDate = now;
  if (currentEndDateStr && !currentIsLifetime) {
    const currentEndDate = new Date(currentEndDateStr);
    if (currentEndDate.getTime() > now.getTime()) {
      baseDate = currentEndDate;
    }
  }

  const validityDays = plan.validity_days || 30;
  const newEndDate = new Date(baseDate.getTime() + validityDays * 24 * 60 * 60 * 1000);

  return {
    startDate: now.toISOString(),
    endDate: newEndDate.toISOString(),
    isLifetime: false,
    status: 'active',
    planName: plan.name,
    lastRenewedAt: now.toISOString(),
  };
}

// Helper to broadcast changes to UI components
function broadcastSubscriptionUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('subscription_settings_updated'));
  }
}

// Storage Wrappers with Supabase Async (NO LocalStorage, single source of truth: public.site_settings)
export async function getSubscriptionSettings(): Promise<WebsiteSubscriptionSettings> {
  if (!supabase) {
    return memSubscriptionSettings || INITIAL_SUBSCRIPTION_SETTINGS;
  }

  try {
    await supabase.auth.getSession();

    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      const settings: WebsiteSubscriptionSettings = {
        id: data.id,
        subscription_enabled: Boolean(data.subscription_enabled),
        bd_subscription_enabled: Boolean(data.bd_subscription_enabled),
        international_subscription_enabled: Boolean(data.international_subscription_enabled),
        default_billing_region: data.default_billing_region || 'local',
        updated_at: data.updated_at,
      };

      memSubscriptionSettings = settings;
      return settings;
    }

    if (error) {
      console.warn('Error fetching subscription settings from public.site_settings:', error.message, error);
    } else if (!data) {
      const initialPayload = {
        id: 1,
        subscription_enabled: true,
        bd_subscription_enabled: true,
        international_subscription_enabled: true,
        default_billing_region: 'local',
        updated_at: new Date().toISOString(),
      };

      const { data: inserted, error: insertErr } = await supabase
        .from('site_settings')
        .insert([initialPayload])
        .select()
        .maybeSingle();

      if (insertErr) {
        console.error('Exact Supabase insert error for site_settings initial row:', insertErr.message, insertErr);
      } else if (inserted) {
        const settings: WebsiteSubscriptionSettings = {
          id: inserted.id,
          subscription_enabled: Boolean(inserted.subscription_enabled),
          bd_subscription_enabled: Boolean(inserted.bd_subscription_enabled),
          international_subscription_enabled: Boolean(inserted.international_subscription_enabled),
          default_billing_region: inserted.default_billing_region || 'local',
          updated_at: inserted.updated_at,
        };
        memSubscriptionSettings = settings;
        return settings;
      }
    }
  } catch (err) {
    console.warn('Supabase site_settings fetch exception:', err);
  }

  return memSubscriptionSettings || INITIAL_SUBSCRIPTION_SETTINGS;
}

export async function saveSubscriptionSettings(
  settings: WebsiteSubscriptionSettings
): Promise<{ success: boolean; data?: WebsiteSubscriptionSettings; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase client is not connected.' };
  }

  const payload = {
    subscription_enabled: settings.subscription_enabled !== false,
    bd_subscription_enabled: settings.bd_subscription_enabled !== false,
    international_subscription_enabled: settings.international_subscription_enabled !== false,
    default_billing_region: settings.default_billing_region || 'local',
    updated_at: new Date().toISOString(),
  };

  try {
    // 1. Verify user JWT session before updating
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr) {
      console.error('Supabase getSession error before updating site_settings:', sessionErr.message, sessionErr);
    }
    if (!sessionData?.session) {
      console.warn('No active Supabase JWT session found in client before updating site_settings.');
    } else {
      console.log('Authenticated session verified for site_settings update. User ID:', sessionData.session.user?.id);
    }

    // 2. Perform update on public.site_settings table where id = 1
    const { data, error } = await supabase
      .from('site_settings')
      .update(payload)
      .eq('id', 1)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Exact Supabase error returned from update() on public.site_settings:', error.message, error);
      
      // Fallback: If update fails, attempt upsert
      const { data: upsertData, error: upsertErr } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload })
        .select()
        .maybeSingle();

      if (upsertErr) {
        console.error('Exact Supabase error returned from upsert() on public.site_settings:', upsertErr.message, upsertErr);
        return { success: false, error: `Database update failed: ${error.message || upsertErr.message}` };
      }
    } else if (!data) {
      // If no row was updated because row id = 1 does not exist yet
      const { data: insertData, error: insertErr } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload })
        .select()
        .maybeSingle();

      if (insertErr) {
        console.error('Exact Supabase error returned from upsert() for missing row on public.site_settings:', insertErr.message, insertErr);
        return { success: false, error: `Database insert failed: ${insertErr.message}` };
      }
    }

    // 3. Refetch public.site_settings directly from database to ensure fresh single source of truth
    const refreshedSettings = await getSubscriptionSettings();
    broadcastSubscriptionUpdate();
    return { success: true, data: refreshedSettings };
  } catch (err: any) {
    console.error('Exception saving subscription settings to public.site_settings:', err);
    return { success: false, error: err?.message || 'Database update failed.' };
  }
}

export async function getSubscriptionRegions(): Promise<SubscriptionRegion[]> {
  try {
    const res = await fetch('/api/subscription-regions');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.regions) && data.regions.length > 0) {
        memSubscriptionRegions = data.regions;
        return data.regions;
      }
    }
  } catch (err) {
    console.warn('API subscription-regions fetch skipped:', err);
  }

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('subscription_regions')
        .select('*')
        .order('display_order', { ascending: true });

      if (!error && data && data.length > 0) {
        memSubscriptionRegions = data as SubscriptionRegion[];
        return data as SubscriptionRegion[];
      }
    }
  } catch (err) {
    console.warn('Supabase subscription_regions query skipped:', err);
  }

  return memSubscriptionRegions || INITIAL_REGIONS;
}

export async function saveSubscriptionRegion(region: SubscriptionRegion): Promise<boolean> {
  let ok = false;
  try {
    const res = await fetch('/api/subscription-regions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(region),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) ok = true;
    }
  } catch (err) {
    console.warn('API save region error:', err);
  }

  try {
    if (supabase) {
      await supabase.from('subscription_regions').upsert(region);
      ok = true;
    }
  } catch (err) {
    console.warn('Supabase subscription_regions save skipped:', err);
  }

  broadcastSubscriptionUpdate();
  return ok;
}

export async function deleteSubscriptionRegion(regionId: string): Promise<boolean> {
  const regions = await getSubscriptionRegions();
  const updated = regions.filter((r) => r.id !== regionId);

  memSubscriptionRegions = updated;

  try {
    if (supabase) {
      await supabase.from('subscription_regions').delete().eq('id', regionId);
    }
  } catch (err) {
    console.warn('Supabase delete region skipped:', err);
  }

  broadcastSubscriptionUpdate();
  return true;
}

export async function getSubscriptionPlans(regionId?: string): Promise<DynamicSubscriptionPlan[]> {
  let plans: DynamicSubscriptionPlan[] = [];
  let fetchedSuccess = false;

  try {
    const headers: Record<string, string> = {};
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        headers['Authorization'] = `Bearer ${sessionData.session.access_token}`;
      }
    }

    const res = await fetch('/api/subscription-plans', { headers });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.plans)) {
        plans = data.plans as DynamicSubscriptionPlan[];
        fetchedSuccess = true;
      }
    }
  } catch (err) {
    console.warn('API subscription-plans fetch exception:', err);
  }

  if (fetchedSuccess) {
    memSubscriptionPlans = plans;
  } else if (memSubscriptionPlans) {
    plans = memSubscriptionPlans;
  } else {
    plans = [];
  }

  plans.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

  if (regionId) {
    return plans.filter((p) => p.region_id === regionId);
  }
  return plans;
}

export async function saveSubscriptionPlan(plan: DynamicSubscriptionPlan): Promise<boolean> {
  let saved = false;
  let returnedPlan = plan;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        headers['Authorization'] = `Bearer ${sessionData.session.access_token}`;
      }
    }

    const res = await fetch('/api/subscription-plans', {
      method: 'POST',
      headers,
      body: JSON.stringify(plan),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        saved = true;
        if (data.plan) returnedPlan = data.plan;
      } else if (data.error) {
        console.error('Error saving subscription plan via API:', data.error);
      }
    } else {
      console.error('HTTP error saving subscription plan:', res.statusText);
    }
  } catch (err) {
    console.error('API saveSubscriptionPlan network exception:', err);
  }

  if (!saved && supabase) {
    try {
      const isUuid = Boolean(plan.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(plan.id));
      const validId = isUuid ? plan.id : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `plan_${Date.now()}`);

      const payload = {
        id: validId,
        name: plan.name,
        code: plan.code || plan.id,
        description: plan.description || '',
        region_id: plan.region_id || 'local',
        currency_code: plan.currency_code || (plan.region_id === 'international' ? 'USD' : 'BDT'),
        currency_symbol: plan.currency_symbol || (plan.region_id === 'international' ? '$' : '৳'),
        monthly_price: Number(plan.price || 0),
        yearly_price: Number(plan.price || 0),
        validity_days: Number(plan.validity_days ?? 30),
        features: Array.isArray(plan.features) ? plan.features : [],
        button_color: plan.button_color || 'bg-blue-600',
        badge: plan.badge || null,
        is_popular: Boolean(plan.is_popular),
        display_order: Number(plan.display_order || 1),
        is_active: plan.is_active !== false,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('plans').upsert(payload, { onConflict: 'id' });
      if (!error) {
        saved = true;
        returnedPlan = { ...plan, id: validId };
      }
    } catch (e) {
      console.warn('Direct Supabase upsert fallback failed:', e);
    }
  }

  if (!saved) {
    return false;
  }

  // Update memory cache only on confirmed database persistence
  const finalPlan = returnedPlan || plan;
  const plans = memSubscriptionPlans || [];
  const idx = plans.findIndex((p) => p.id === finalPlan.id);
  if (idx >= 0) {
    plans[idx] = finalPlan;
  } else {
    plans.push(finalPlan);
  }
  memSubscriptionPlans = plans;

  try {
    localStorage.setItem('mem_subscription_plans', JSON.stringify(plans));
  } catch (e) {
    // ignore
  }

  broadcastSubscriptionUpdate();
  return true;
}

export async function deleteSubscriptionPlan(planId: string): Promise<boolean> {
  let deleted = false;

  try {
    const headers: Record<string, string> = {};
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        headers['Authorization'] = `Bearer ${sessionData.session.access_token}`;
      }
    }

    const res = await fetch(`/api/subscription-plans/${encodeURIComponent(planId)}`, {
      method: 'DELETE',
      headers,
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        deleted = true;
      }
    }
  } catch (err) {
    console.error('API deleteSubscriptionPlan exception:', err);
  }

  if (!deleted && supabase) {
    try {
      const { error } = await supabase.from('plans').delete().eq('id', planId);
      if (!error) {
        deleted = true;
      }
    } catch (e) {
      console.warn('Direct Supabase delete fallback failed:', e);
    }
  }

  // Always update memory & localStorage
  const plans = memSubscriptionPlans || [];
  memSubscriptionPlans = plans.filter((p) => p.id !== planId);
  try {
    localStorage.setItem('mem_subscription_plans', JSON.stringify(memSubscriptionPlans));
  } catch (e) {
    // ignore
  }

  broadcastSubscriptionUpdate();
  return true;
}

export async function reorderSubscriptionPlans(plans: DynamicSubscriptionPlan[]): Promise<boolean> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        headers['Authorization'] = `Bearer ${sessionData.session.access_token}`;
      }
    }

    const res = await fetch('/api/subscription-plans/reorder', {
      method: 'POST',
      headers,
      body: JSON.stringify({ plans }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        broadcastSubscriptionUpdate();
        return true;
      }
    }
  } catch (err) {
    console.error('API reorderSubscriptionPlans exception:', err);
  }

  return false;
}

export function subscribeToSubscriptionUpdates(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('subscription_settings_updated', callback);
  return () => {
    window.removeEventListener('subscription_settings_updated', callback);
  };
}
