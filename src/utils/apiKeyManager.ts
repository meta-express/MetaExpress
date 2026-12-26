import { AIProvider } from '../types';
import { supabase } from '../lib/supabaseClient';

export interface ApiKeyItem {
  id: string;
  user_id: string;
  provider: AIProvider;
  name: string;
  apiKey: string; // Used server-side or in secure validation
  encrypted_key: string; // Encrypted representation
  masked_key: string;
  maskedKey: string; // Compatibility alias
  validated: boolean;
  status: 'Valid' | 'Invalid' | 'Cooldown' | 'Rate Limited' | 'Quota Exceeded' | 'Unverified';
  is_active: boolean;
  isActive: boolean; // Compatibility alias
  priority: number;
  available_models: string[];
  modelAccess?: string[]; // Compatibility alias
  account_type: string;
  accountType?: string; // Compatibility alias
  created_at: string;
  updated_at: string;
  last_validated_at: string;
  validatedAt?: string; // Compatibility alias
  last_used_at: string;
  lastUsed?: string; // Compatibility alias
  usage_count: number;
  usageCount: number; // Compatibility alias
  last_error?: string;
  lastError?: string; // Compatibility alias
  detectedProvider?: string;
  health: 'Healthy' | 'Degraded' | 'Failed';
  responseTime: number; // in ms
  quotaStatus: 'Normal' | 'Rate Limited' | 'Quota Exceeded';
  cooldownUntil?: number; // timestamp in ms
}

// Strictly in-memory storage for active user session only (NO localStorage persistence)
let inMemoryApiKeys: ApiKeyItem[] = [];
let activeUserId: string | null = null;
let lastUsedKeyId: string | null = null;

export function getLastUsedKeyId(): string | null {
  return lastUsedKeyId;
}

export function setLastUsedKeyId(id: string | null): void {
  lastUsedKeyId = id;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('api-keys-updated'));
  }
}

/**
  Encrypt key helper (simulated base64 buffer cipher for security display)
 */
export function encryptKey(rawKey: string): string {
  if (!rawKey) return '';
  try {
    const b64 = btoa(rawKey);
    return `enc_v1_${b64.split('').reverse().join('')}`;
  } catch {
    return `enc_v1_${rawKey}`;
  }
}

/**
  Mask key helper (never displays full key)
 */
export function maskKey(rawKey: string): string {
  if (!rawKey || rawKey.length < 8) return '••••••••';
  const prefix = rawKey.slice(0, 4);
  const suffix = rawKey.slice(-4);
  return `${prefix}••••••••${suffix}`;
}

export function clearMemoryApiKeys(): void {
  inMemoryApiKeys = [];
  activeUserId = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('api-keys-updated'));
  }
}

export async function fetchUserApiKeysFromSupabase(userId: string): Promise<ApiKeyItem[]> {
  activeUserId = userId;
  if (!userId || !supabase) {
    inMemoryApiKeys = [];
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('api-keys-updated'));
    }
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase fetch user_api_keys warning:', error.message);
      return inMemoryApiKeys;
    }

    if (data && Array.isArray(data)) {
      inMemoryApiKeys = data.map((row) => formatRowToApiKeyItem(row, userId));
    } else {
      inMemoryApiKeys = [];
    }
  } catch (err) {
    console.warn('Failed to load API keys from Supabase user_api_keys:', err);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('api-keys-updated'));
  }
  return inMemoryApiKeys;
}

function formatRowToApiKeyItem(row: any, userId: string): ApiKeyItem {
  const details = row.details || {};
  const rawKey = row.api_key || details.apiKey || row.encrypted_key || '';
  const masked = row.masked_key || details.maskedKey || maskKey(rawKey);
  const enc = row.encrypted_key || details.encrypted_key || encryptKey(rawKey);
  const isValid = row.is_valid ?? details.validated ?? (row.status === 'active' || row.status === 'Valid');
  const isActive = row.is_active ?? details.is_active ?? true;
  const provider = (row.provider || details.provider || 'gemini').toLowerCase() as AIProvider;

  return {
    id: row.id,
    user_id: row.user_id || userId,
    provider,
    name: row.name || details.name || `${provider.toUpperCase()} Key`,
    apiKey: rawKey,
    encrypted_key: enc,
    masked_key: masked,
    maskedKey: masked,
    validated: isValid,
    status: isValid ? 'Valid' : 'Invalid',
    is_active: isActive,
    isActive: isActive,
    priority: details.priority || 1,
    available_models: details.available_models || [],
    modelAccess: details.available_models || [],
    account_type: details.account_type || 'Standard Tier',
    accountType: details.account_type || 'Standard Tier',
    created_at: row.created_at || new Date().toISOString(),
    updated_at: row.updated_at || details.updated_at || new Date().toISOString(),
    last_validated_at: row.last_validated_at || details.last_validated_at || new Date().toISOString(),
    validatedAt: row.last_validated_at || details.last_validated_at || new Date().toISOString(),
    last_used_at: row.last_used_at || details.last_used_at || 'Never',
    lastUsed: row.last_used_at || details.last_used_at || 'Never',
    usage_count: row.calls_count ?? details.usage_count ?? 0,
    usageCount: row.calls_count ?? details.usage_count ?? 0,
    last_error: details.last_error,
    lastError: details.last_error,
    detectedProvider: provider,
    health: isValid ? 'Healthy' : 'Failed',
    responseTime: details.responseTime || 120,
    quotaStatus: details.quotaStatus || 'Normal',
    cooldownUntil: details.cooldownUntil,
  };
}

export function getStoredApiKeys(): ApiKeyItem[] {
  return inMemoryApiKeys;
}

function formatApiKeyItem(k: Partial<ApiKeyItem>): ApiKeyItem {
  const now = new Date().toISOString();
  const rawKey = k.apiKey || '';
  const masked = k.masked_key || k.maskedKey || maskKey(rawKey);
  const enc = k.encrypted_key || encryptKey(rawKey);

  const isValidUuid = Boolean(k.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k.id));
  const finalId = isValidUuid ? k.id! : crypto.randomUUID();

  return {
    id: finalId,
    user_id: k.user_id || activeUserId || 'user_default',
    provider: (k.provider || 'gemini') as AIProvider,
    name: k.name || `${(k.provider || 'gemini').toUpperCase()} Key`,
    apiKey: rawKey,
    encrypted_key: enc,
    masked_key: masked,
    maskedKey: masked,
    validated: k.validated ?? (k.status === 'Valid'),
    status: k.status || 'Valid',
    is_active: k.is_active ?? k.isActive ?? true,
    isActive: k.is_active ?? k.isActive ?? true,
    priority: k.priority ?? 1,
    available_models: k.available_models || k.modelAccess || [],
    modelAccess: k.available_models || k.modelAccess || [],
    account_type: k.account_type || k.accountType || '',
    accountType: k.account_type || k.accountType || '',
    created_at: k.created_at || now,
    updated_at: k.updated_at || now,
    last_validated_at: k.last_validated_at || k.validatedAt || now,
    validatedAt: k.last_validated_at || k.validatedAt || now,
    last_used_at: k.last_used_at || k.lastUsed || 'Never',
    lastUsed: k.last_used_at || k.lastUsed || 'Never',
    usage_count: k.usage_count ?? k.usageCount ?? 0,
    usageCount: k.usage_count ?? k.usageCount ?? 0,
    last_error: k.last_error || k.lastError,
    lastError: k.last_error || k.lastError,
    detectedProvider: k.detectedProvider || k.provider,
    health: k.health || (k.status === 'Valid' ? 'Healthy' : k.status === 'Cooldown' ? 'Degraded' : 'Failed'),
    responseTime: k.responseTime || 0,
    quotaStatus: k.quotaStatus || (k.status === 'Quota Exceeded' ? 'Quota Exceeded' : k.status === 'Rate Limited' ? 'Rate Limited' : 'Normal'),
    cooldownUntil: k.cooldownUntil,
  };
}

export function saveApiKeys(keys: ApiKeyItem[]): void {
  inMemoryApiKeys = keys;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('api-keys-updated'));
  }
}

async function syncKeyToSupabase(item: ApiKeyItem): Promise<void> {
  if (!supabase || !activeUserId) return;
  try {
    const providerVal = (item.provider || 'gemini').toLowerCase();
    const validProvider = ['gemini', 'openai', 'mistral'].includes(providerVal) ? providerVal : 'gemini';

    const isValidUuid = Boolean(item.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id));
    const validId = isValidUuid ? item.id : crypto.randomUUID();
    item.id = validId;

    const payload: any = {
      id: validId,
      user_id: activeUserId,
      provider: validProvider,
      api_key: item.apiKey || '',
      is_active: Boolean(item.is_active),
      is_valid: item.validated ?? (item.status === 'Valid'),
      last_validated_at: item.last_validated_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('user_api_keys')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .maybeSingle();

    if (error) {
      console.warn('Sync user_api_keys notice:', error.message);
    } else if (data?.id) {
      item.id = data.id;
    }
  } catch (e) {
    console.warn('Sync API key to Supabase user_api_keys notice:', e);
  }
}

export function hasValidApiKeyForProvider(provider: AIProvider): boolean {
  const keys = getStoredApiKeys();
  return keys.some(
    (k) => k.provider === provider && k.is_active && k.validated && k.status === 'Valid'
  );
}

/**
  Save new API key ONLY after backend validation succeeds
 */
export function addValidatedApiKey(
  provider: AIProvider,
  name: string,
  apiKey: string,
  valResult: {
    valid: boolean;
    provider: string;
    detectedProvider: string;
    accountType: string;
    modelAccess: string[];
    validatedAt: string;
    status: string;
    message?: string;
    latencyMs?: number;
  }
): ApiKeyItem {
  const current = getStoredApiKeys();
  const now = new Date().toISOString();
  const masked = maskKey(apiKey);
  const enc = encryptKey(apiKey);

  const newUuid = crypto.randomUUID();

  const newItem: ApiKeyItem = formatApiKeyItem({
    id: newUuid,
    user_id: activeUserId || 'user_default',
    provider,
    name: name || `${valResult.detectedProvider || provider.toUpperCase()} Key`,
    apiKey,
    encrypted_key: enc,
    masked_key: masked,
    maskedKey: masked,
    validated: valResult.valid,
    status: valResult.valid ? 'Valid' : 'Invalid',
    is_active: valResult.valid,
    isActive: valResult.valid,
    priority: current.filter((k) => k.provider === provider).length + 1,
    available_models: valResult.modelAccess || [],
    account_type: valResult.accountType || 'Standard Tier',
    created_at: now,
    updated_at: now,
    last_validated_at: valResult.validatedAt || now,
    last_used_at: 'Never',
    usage_count: 0,
    detectedProvider: valResult.detectedProvider,
    health: valResult.valid ? 'Healthy' : 'Failed',
    responseTime: valResult.latencyMs || 140,
    quotaStatus: 'Normal',
  });

  const updated = [newItem, ...current];
  saveApiKeys(updated);

  if (activeUserId) {
    syncKeyToSupabase(newItem);
  }

  return newItem;
}

export function updateApiKeyValidation(
  id: string,
  validationData: {
    valid: boolean;
    status: 'Valid' | 'Cooldown' | 'Rate Limited' | 'Quota Exceeded' | 'Unverified' | 'Invalid';
    detectedProvider?: string;
    accountType?: string;
    modelAccess?: string[];
    validatedAt?: string;
    lastError?: string;
    latencyMs?: number;
  }
): ApiKeyItem[] {
  const current = getStoredApiKeys();
  const now = new Date().toISOString();
  let updatedItem: ApiKeyItem | null = null;

  const updated = current.map((k) => {
    if (k.id === id) {
      updatedItem = formatApiKeyItem({
        ...k,
        validated: validationData.valid,
        status: validationData.valid ? 'Valid' : validationData.status,
        is_active: validationData.valid ? k.is_active : false,
        isActive: validationData.valid ? k.is_active : false,
        detectedProvider: validationData.detectedProvider || k.detectedProvider,
        account_type: validationData.accountType || k.account_type,
        available_models: validationData.modelAccess || k.available_models,
        last_validated_at: validationData.validatedAt || now,
        updated_at: now,
        last_error: validationData.valid ? undefined : validationData.lastError,
        health: validationData.valid ? 'Healthy' : 'Failed',
        responseTime: validationData.latencyMs || k.responseTime,
        quotaStatus: validationData.status === 'Quota Exceeded' ? 'Quota Exceeded' : validationData.status === 'Rate Limited' ? 'Rate Limited' : 'Normal',
      });
      return updatedItem;
    }
    return k;
  });

  saveApiKeys(updated);
  if (updatedItem && activeUserId) {
    syncKeyToSupabase(updatedItem);
  }
  return updated;
}

export function markKeyCooldown(
  id: string, 
  durationMs = 30000, 
  errorMsg?: string, 
  explicitCooldownUntil?: number
): ApiKeyItem[] {
  const current = getStoredApiKeys();
  if (!id || ['gemini', 'openai', 'mistral', 'claude', 'system-default-gemini'].includes(id)) {
    return current;
  }
  const now = Date.now();
  let updatedItem: ApiKeyItem | null = null;

  const updated = current.map((k) => {
    if (k.id === id) {
      const isAlreadyCooling = Boolean(k.cooldownUntil && k.cooldownUntil > now);
      // DO NOT reset/extend cooldown if key is already cooling down unless an explicit target is passed
      const targetCooldownUntil = explicitCooldownUntil || (isAlreadyCooling ? k.cooldownUntil! : now + durationMs);

      updatedItem = {
        ...k,
        status: 'Cooldown' as const,
        health: 'Degraded' as const,
        cooldownUntil: targetCooldownUntil,
        last_error: errorMsg || k.last_error || 'Rate limit / quota cooldown active',
        lastError: errorMsg || k.lastError || 'Rate limit / quota cooldown active',
      };
      return updatedItem;
    }
    return k;
  });

  saveApiKeys(updated);
  if (updatedItem && activeUserId) {
    syncKeyToSupabase(updatedItem);
  }
  return updated;
}

export function toggleApiKey(id: string): ApiKeyItem[] {
  const current = getStoredApiKeys();
  const now = new Date().toISOString();
  let updatedItem: ApiKeyItem | null = null;

  const updated = current.map((k) => {
    if (k.id === id) {
      const nextActive = !k.is_active;
      updatedItem = formatApiKeyItem({
        ...k,
        is_active: nextActive,
        isActive: nextActive,
        updated_at: now,
      });
      return updatedItem;
    }
    return k;
  });

  saveApiKeys(updated);
  if (updatedItem && activeUserId) {
    syncKeyToSupabase(updatedItem);
  }
  return updated;
}

export function deleteApiKey(id: string): ApiKeyItem[] {
  const current = getStoredApiKeys();
  const updated = current.filter((k) => k.id !== id);
  saveApiKeys(updated);

  if (activeUserId && supabase && id) {
    supabase
      .from('user_api_keys')
      .delete()
      .eq('id', id)
      .eq('user_id', activeUserId)
      .then(() => {});
  }

  return updated;
}

/**
  Auto rotation logic: Switches to next validated active key when 429/quota/rate limit occurs
 */
export function rotateToNextActiveKey(
  provider: AIProvider,
  failedKeyId?: string,
  errorReason?: string
): { nextKey: ApiKeyItem | null; rotationNotice?: string } {
  const keys = getStoredApiKeys();
  const now = new Date().toISOString();

  // Mark failed key as degraded/cooldown
  let updatedKeys = keys.map((k) => {
    if (k.id === failedKeyId) {
      const isAlreadyCooling = Boolean(k.cooldownUntil && k.cooldownUntil > Date.now());
      const targetCooldownUntil = isAlreadyCooling ? k.cooldownUntil! : Date.now() + 30000;
      return formatApiKeyItem({
        ...k,
        status: 'Rate Limited',
        health: 'Degraded',
        quotaStatus: 'Rate Limited',
        last_error: errorReason || '429 Rate limit / Quota exceeded',
        cooldownUntil: targetCooldownUntil,
        updated_at: now,
      });
    }
    return k;
  });

  // Find next validated, active, healthy key for the provider
  const candidate = updatedKeys.find(
    (k) =>
      k.provider === provider &&
      k.id !== failedKeyId &&
      k.validated &&
      k.is_active &&
      k.status !== 'Invalid' &&
      k.status !== 'Cooldown' &&
      (!k.cooldownUntil || k.cooldownUntil < Date.now())
  );

  saveApiKeys(updatedKeys);

  if (candidate) {
    lastUsedKeyId = candidate.id;
    const notice = `Auto-rotation: Switched to API Key #${candidate.name} (${candidate.masked_key}) due to ${errorReason || 'rate limit'}.`;
    console.warn(`[Auto-Rotation] ${notice}`);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('api-key-rotated', {
          detail: { nextKey: candidate, notice },
        })
      );
    }
    return { nextKey: candidate, rotationNotice: notice };
  }

  return { nextKey: null };
}

export function markKeySuccess(id: string, responseTimeMs?: number): ApiKeyItem[] {
  lastUsedKeyId = id;
  const current = getStoredApiKeys();
  const now = new Date().toISOString();
  let updatedItem: ApiKeyItem | null = null;

  const updated = current.map((k) => {
    if (k.id === id) {
      updatedItem = formatApiKeyItem({
        ...k,
        status: 'Valid',
        health: 'Healthy',
        quotaStatus: 'Normal',
        cooldownUntil: undefined,
        last_error: undefined,
        usage_count: (k.usage_count || 0) + 1,
        last_used_at: 'Just now',
        updated_at: now,
        responseTime: responseTimeMs || k.responseTime,
      });
      return updatedItem;
    }
    return k;
  });

  saveApiKeys(updated);
  if (updatedItem && activeUserId) {
    syncKeyToSupabase(updatedItem);
  }
  return updated;
}
