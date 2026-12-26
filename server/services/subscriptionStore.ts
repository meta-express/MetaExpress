import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface DynamicSubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description: string;
  region_id: string;
  currency_code: string;
  currency_symbol: string;
  price: number;
  billing_type: 'monthly' | 'yearly' | 'lifetime' | 'one_time';
  validity_days: number;
  validity_label: string;
  discount_percent: number;
  features: string[];
  button_text: string;
  button_color: string;
  badge?: string;
  is_popular: boolean;
  display_order: number;
  is_active: boolean;
}

export interface SubscriptionRegion {
  id: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  flag_icon: string;
  is_enabled: boolean;
  display_order: number;
}

// In-memory server cache to ensure zero data loss across hot updates
let serverPlansCache: DynamicSubscriptionPlan[] = [];
let serverRegionsCache: SubscriptionRegion[] = [
  {
    id: 'local',
    name: 'Bangladesh (BDT)',
    currency_code: 'BDT',
    currency_symbol: '৳',
    flag_icon: '🇧🇩',
    is_enabled: true,
    display_order: 1,
  },
  {
    id: 'international',
    name: 'International (USD)',
    currency_code: 'USD',
    currency_symbol: '$',
    flag_icon: '🌐',
    is_enabled: true,
    display_order: 2,
  },
];

export function getSupabaseServerClient(): SupabaseClient {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw new Error('[Server] Supabase URL (VITE_SUPABASE_URL or SUPABASE_URL) is missing from server environment.');
  }

  if (!serviceKey) {
    throw new Error('[Server] SUPABASE_SERVICE_ROLE_KEY is missing from server environment. Server operations require SUPABASE_SERVICE_ROLE_KEY.');
  }

  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function getSubscriptionPlansServer(_authHeader?: string): Promise<DynamicSubscriptionPlan[]> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('display_order', { ascending: true });

      if (!error && Array.isArray(data)) {
        const fetchedPlans: DynamicSubscriptionPlan[] = data.map((d: any) => ({
          id: d.id,
          name: d.name,
          code: d.code || d.id,
          description: d.description || '',
          region_id: d.region_id || (d.currency_code === 'USD' ? 'international' : 'local'),
          currency_code: d.currency_code || (d.region_id === 'international' ? 'USD' : 'BDT'),
          currency_symbol: d.currency_symbol || (d.region_id === 'international' ? '$' : '৳'),
          price: Number(d.monthly_price ?? d.yearly_price ?? 0),
          billing_type: (d.validity_days >= 36500 ? 'lifetime' : d.validity_days >= 365 ? 'yearly' : 'monthly') as any,
          validity_days: d.validity_days ?? 30,
          validity_label: d.validity_days >= 36500 ? 'Lifetime Access' : `${d.validity_days ?? 30} Days Validity`,
          discount_percent: 0,
          features: Array.isArray(d.features) ? d.features : [],
          button_text: `Subscribe (${d.name})`,
          button_color: d.button_color || 'bg-blue-600',
          badge: d.badge || undefined,
          is_popular: Boolean(d.is_popular),
          display_order: Number(d.display_order ?? 1),
          is_active: d.is_active !== false,
          created_at: d.created_at,
          updated_at: d.updated_at,
        }));

        serverPlansCache = fetchedPlans;
        return fetchedPlans;
      } else if (error) {
        console.warn('[Server] Supabase public.plans fetch error:', error.message);
      }
    } catch (err: any) {
      console.warn('[Server] Supabase public.plans fetch exception:', err?.message || err);
    }
  }

  return serverPlansCache;
}

export async function saveSubscriptionPlanServer(
  plan: DynamicSubscriptionPlan,
  _authHeader?: string
): Promise<{ success: boolean; plan?: DynamicSubscriptionPlan; error?: string }> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      const isUuid = Boolean(plan.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(plan.id));
      const validId = isUuid ? plan.id : crypto.randomUUID();

      const baseCode = (plan.code || plan.name || 'plan').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '') || 'plan';

      const payload: Record<string, any> = {
        id: validId,
        name: plan.name,
        code: plan.code ? plan.code : `${baseCode}_${Date.now().toString(36)}`,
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

      let { data, error } = await supabase
        .from('plans')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .maybeSingle();

      // If duplicate code constraint error occurs (23505), append timestamp to code and retry once
      if (error && error.code === '23505') {
        console.warn('[Server] Duplicate code constraint hit. Retrying upsert with unique code suffix...');
        payload.code = `${baseCode}_${Date.now().toString(36)}`;
        const retryRes = await supabase
          .from('plans')
          .upsert(payload, { onConflict: 'id' })
          .select()
          .maybeSingle();
        data = retryRes.data;
        error = retryRes.error;
      }

      if (error) {
        console.error('[Server] Supabase public.plans upsert error:', error.message);
        return { success: false, error: error.message };
      }

      const savedPlan: DynamicSubscriptionPlan = {
        id: data?.id || validId,
        name: data?.name || plan.name,
        code: data?.code || payload.code,
        description: data?.description ?? plan.description ?? '',
        region_id: data?.region_id || plan.region_id || 'local',
        currency_code: data?.currency_code || plan.currency_code || 'BDT',
        currency_symbol: data?.currency_symbol || plan.currency_symbol || '৳',
        price: Number(data?.monthly_price ?? plan.price ?? 0),
        billing_type: plan.billing_type || 'monthly',
        validity_days: Number(data?.validity_days ?? plan.validity_days ?? 30),
        validity_label: plan.validity_label || `${plan.validity_days || 30} Days`,
        discount_percent: Number(plan.discount_percent || 0),
        features: Array.isArray(data?.features) ? data.features : plan.features || [],
        button_text: plan.button_text || `Subscribe (${plan.name})`,
        button_color: data?.button_color || plan.button_color || 'bg-blue-600',
        badge: data?.badge ?? plan.badge ?? '',
        is_popular: Boolean(data?.is_popular ?? plan.is_popular),
        display_order: Number(data?.display_order ?? plan.display_order ?? 1),
        is_active: data?.is_active !== false,
      };

      // Update in-memory cache with persisted DB object
      const existingIdx = serverPlansCache.findIndex((p) => p.id === savedPlan.id);
      if (existingIdx >= 0) {
        serverPlansCache[existingIdx] = savedPlan;
      } else {
        serverPlansCache.push(savedPlan);
      }

      return { success: true, plan: savedPlan };
    } catch (err: any) {
      console.error('[Server] Exception upserting plan to public.plans:', err?.message || err);
      return { success: false, error: err?.message || 'Failed to save plan to database.' };
    }
  }

  return { success: false, error: 'Database connection unavailable' };
}

export async function deleteSubscriptionPlanServer(
  planId: string,
  _authHeader?: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      const { error } = await supabase
        .from('plans')
        .delete()
        .eq('id', planId);

      if (error) {
        console.error('[Server] Error deleting plan from public.plans:', error.message);
        return { success: false, error: error.message };
      }

      serverPlansCache = serverPlansCache.filter((p) => p.id !== planId);
      return { success: true };
    } catch (err: any) {
      console.error('[Server] Exception deleting plan from public.plans:', err?.message || err);
      return { success: false, error: err?.message || 'Database exception deleting plan' };
    }
  }

  return { success: false, error: 'Database connection unavailable' };
}

export async function reorderSubscriptionPlansServer(
  plans: DynamicSubscriptionPlan[],
  _authHeader?: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      for (const p of plans) {
        const { error } = await supabase
          .from('plans')
          .update({ display_order: p.display_order })
          .eq('id', p.id);

        if (error) {
          console.error('[Server] Error reordering plans in public.plans:', error.message);
          return { success: false, error: error.message };
        }
      }

      const map = new Map(plans.map((p, idx) => [p.id, idx + 1]));
      serverPlansCache = serverPlansCache.map((p) => {
        if (map.has(p.id)) {
          return { ...p, display_order: map.get(p.id)! };
        }
        return p;
      });

      return { success: true };
    } catch (err: any) {
      console.error('[Server] Exception reordering plans in public.plans:', err?.message || err);
      return { success: false, error: err?.message || 'Database exception reordering plans' };
    }
  }

  return { success: false, error: 'Database connection unavailable' };
}

export async function getSubscriptionRegionsServer(authHeader?: string): Promise<SubscriptionRegion[]> {
  return serverRegionsCache;
}

export async function saveSubscriptionRegionServer(
  region: SubscriptionRegion,
  authHeader?: string
): Promise<{ success: boolean; region?: SubscriptionRegion }> {
  const idx = serverRegionsCache.findIndex((r) => r.id === region.id);
  if (idx >= 0) {
    serverRegionsCache[idx] = region;
  } else {
    serverRegionsCache.push(region);
  }
  return { success: true, region };
}
