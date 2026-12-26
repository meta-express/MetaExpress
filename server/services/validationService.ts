export interface ValidationResponse {
  valid: boolean;
  provider: string;
  detectedProvider: string;
  suggestedProvider?: string;
  reason?:
    | 'Wrong Provider'
    | 'Expired'
    | 'Revoked'
    | 'Authentication Failed'
    | 'Malformed API Key'
    | 'Provider Unavailable'
    | 'Network Error';
  status: 'active' | 'invalid';
  message: string;
  modelAccess: string[];
  accountType: string;
  validatedAt: string;
  latencyMs?: number;
}

export type SupportedProvider = 'gemini' | 'openai' | 'mistral' | 'openrouter' | 'groq';

export const PROVIDER_DISPLAY_NAMES: Record<SupportedProvider, string> = {
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  mistral: 'Mistral AI',
  openrouter: 'OpenRouter',
  groq: 'Groq Cloud',
};

/**
 * Detect provider from API Key string format
 */
export function detectProviderKeyFormat(apiKey: string): SupportedProvider | null {
  const key = apiKey.trim().replace(/^["']|["']$/g, '');
  if (key.startsWith('AIza')) return 'gemini';
  if (key.startsWith('sk-or-v1-')) return 'openrouter';
  if (key.startsWith('gsk_')) return 'groq';
  if (key.startsWith('sk-') || key.startsWith('sess-')) return 'openai';
  if (key.startsWith('mis_')) return 'mistral';
  return null;
}

/**
 * Helper to classify HTTP errors into user-friendly failure reasons
 */
function classifyErrorReason(status: number, message: string): ValidationResponse['reason'] {
  const msg = message.toLowerCase();
  if (msg.includes('wrong provider')) return 'Wrong Provider';
  if (msg.includes('expired')) return 'Expired';
  if (msg.includes('revoked') || msg.includes('disabled') || msg.includes('suspended')) return 'Revoked';
  if (status === 401 || status === 403) return 'Authentication Failed';
  if (status === 400) {
    if (msg.includes('key not valid') || msg.includes('invalid') || msg.includes('unauthorized') || msg.includes('not_found')) {
      return 'Authentication Failed';
    }
    if (msg.includes('format') || msg.includes('malformed')) {
      return 'Malformed API Key';
    }
    return 'Authentication Failed';
  }
  if (status >= 500) return 'Provider Unavailable';
  return 'Authentication Failed';
}

/**
 * Adapter 1: Validate Google Gemini API Key via Official Generative Language API
 */
export async function validateGeminiKey(apiKey: string): Promise<ValidationResponse> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  const detectedFormat = detectProviderKeyFormat(cleanKey) || 'gemini';
  const detectedName = PROVIDER_DISPLAY_NAMES[detectedFormat] || 'Google Gemini';

  // Mask key for logging
  const maskedKey = cleanKey.length > 8 ? `${cleanKey.slice(0, 4)}...${cleanKey.slice(-4)}` : '***';

  // Method 1: Query parameter authentication (Standard Google AI REST API format)
  const targetUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`;
  console.log(`[Gemini Validation Debug] Attempting Method 1 (Query Param)`);
  console.log(`[Gemini Validation Debug] Request URL: https://generativelanguage.googleapis.com/v1beta/models?key=${maskedKey}`);
  console.log(`[Gemini Validation Debug] Method: GET`);
  console.log(`[Gemini Validation Debug] Headers: { Accept: "application/json" }`);

  try {
    let res = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    let rawText = await res.text();
    console.log(`[Gemini Validation Debug] Method 1 Response Status: ${res.status} ${res.statusText}`);
    console.log(`[Gemini Validation Debug] Method 1 Raw Body: ${rawText}`);

    // Method 2 Fallback: Header authentication (x-goog-api-key) without query param if Method 1 returned non-ok
    if (!res.ok) {
      console.log(`[Gemini Validation Debug] Method 1 failed with ${res.status}. Attempting Method 2 (x-goog-api-key header)...`);
      const headerUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
      const fallbackRes = await fetch(headerUrl, {
        method: 'GET',
        headers: {
          'x-goog-api-key': cleanKey,
          Accept: 'application/json',
        },
      });
      const fallbackText = await fallbackRes.text();
      console.log(`[Gemini Validation Debug] Method 2 Response Status: ${fallbackRes.status} ${fallbackRes.statusText}`);
      console.log(`[Gemini Validation Debug] Method 2 Raw Body: ${fallbackText}`);

      if (fallbackRes.ok) {
        res = fallbackRes;
        rawText = fallbackText;
      }
    }

    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        // empty JSON
      }

      const rawModels: any[] = Array.isArray(data.models) ? data.models : [];
      let modelAccess = rawModels
        .map((m) => {
          if (typeof m === 'string') return m.replace(/^models\//, '');
          if (m && m.name) return m.name.replace(/^models\//, '');
          if (m && m.displayName) return m.displayName;
          return '';
        })
        .filter(Boolean)
        .slice(0, 15);

      if (modelAccess.length === 0) {
        modelAccess = ['gemini-2.5-flash', 'gemini-3.6-flash'];
      }

      return {
        valid: true,
        provider: 'gemini',
        detectedProvider: detectedName,
        status: 'active',
        message: 'Google Gemini API key verified successfully via official Generative Language API.',
        modelAccess,
        accountType: '',
        validatedAt: now,
        latencyMs,
      };
    } else {
      let errData: any = {};
      try {
        errData = JSON.parse(rawText);
      } catch {
        // non-JSON response
      }

      const googleErrMsg = errData?.error?.message || rawText.slice(0, 300) || res.statusText;
      const googleErrStatus = errData?.error?.status || `HTTP_${res.status}`;
      const reason = classifyErrorReason(res.status, googleErrMsg);

      return {
        valid: false,
        provider: 'gemini',
        detectedProvider: detectedName,
        reason,
        status: 'invalid',
        message: `Google Generative Language API (${res.status} ${googleErrStatus}): ${googleErrMsg}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: now,
        latencyMs,
      };
    }
  } catch (err: any) {
    console.error(`[Gemini Validation Network Exception]:`, err);
    return {
      valid: false,
      provider: 'gemini',
      detectedProvider: detectedName,
      reason: 'Network Error',
      status: 'invalid',
      message: `Gemini network error during validation: ${err.message || 'Connection failed'}`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }
}

/**
 * Adapter 2: Validate OpenAI API Key via Official Models Endpoint
 */
export async function validateOpenAIKey(apiKey: string): Promise<ValidationResponse> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  const detectedFormat = detectProviderKeyFormat(cleanKey) || 'openai';
  const detectedName = PROVIDER_DISPLAY_NAMES[detectedFormat] || 'OpenAI';
  const maskedKey = cleanKey.length > 8 ? `${cleanKey.slice(0, 4)}...${cleanKey.slice(-4)}` : '***';

  console.log(`[OpenAI Validation Debug] Request URL: https://api.openai.com/v1/models`);
  console.log(`[OpenAI Validation Debug] Method: GET`);
  console.log(`[OpenAI Validation Debug] Headers: { Authorization: "Bearer ${maskedKey}" }`);

  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        Accept: 'application/json',
      },
    });

    const rawText = await res.text();
    console.log(`[OpenAI Validation Debug] Response Status: ${res.status} ${res.statusText}`);
    console.log(`[OpenAI Validation Debug] Raw Body: ${rawText}`);
    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {}
      const rawModels: any[] = Array.isArray(data.data) ? data.data : [];
      let modelAccess = rawModels
        .map((m) => m.id)
        .filter((id) => id && (id.includes('gpt') || id.includes('o1') || id.includes('o3') || id.includes('dall-e') || id.includes('tts') || id.includes('whisper')))
        .slice(0, 15);

      if (modelAccess.length === 0) {
        modelAccess = ['gpt-4o', 'gpt-4o-mini', 'o1-preview'];
      }

      return {
        valid: true,
        provider: 'openai',
        detectedProvider: detectedName,
        status: 'active',
        message: 'OpenAI API key verified successfully via official Models API.',
        modelAccess,
        accountType: 'OpenAI Developer Tier',
        validatedAt: now,
        latencyMs,
      };
    } else {
      let errData: any = {};
      try {
        errData = JSON.parse(rawText);
      } catch {}
      const errMsg = errData?.error?.message || rawText.slice(0, 300) || `HTTP ${res.status}: Invalid OpenAI Key`;
      const reason = classifyErrorReason(res.status, errMsg);
      return {
        valid: false,
        provider: 'openai',
        detectedProvider: detectedName,
        reason,
        status: 'invalid',
        message: `OpenAI API (${res.status}): ${errMsg}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: now,
        latencyMs,
      };
    }
  } catch (err: any) {
    console.error(`[OpenAI Validation Exception]:`, err);
    return {
      valid: false,
      provider: 'openai',
      detectedProvider: detectedName,
      reason: 'Network Error',
      status: 'invalid',
      message: `OpenAI connection error: ${err.message || 'Failed to reach OpenAI API'}`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }
}

/**
 * Adapter 3: Validate Mistral AI API Key via Official Models Endpoint
 */
export async function validateMistralKey(apiKey: string): Promise<ValidationResponse> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  const detectedFormat = detectProviderKeyFormat(cleanKey) || 'mistral';
  const detectedName = PROVIDER_DISPLAY_NAMES[detectedFormat] || 'Mistral AI';
  const maskedKey = cleanKey.length > 8 ? `${cleanKey.slice(0, 4)}...${cleanKey.slice(-4)}` : '***';

  console.log(`[Mistral Validation Debug] Request URL: https://api.mistral.ai/v1/models`);
  console.log(`[Mistral Validation Debug] Method: GET`);
  console.log(`[Mistral Validation Debug] Headers: { Authorization: "Bearer ${maskedKey}" }`);

  try {
    const res = await fetch('https://api.mistral.ai/v1/models', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        Accept: 'application/json',
      },
    });

    const rawText = await res.text();
    console.log(`[Mistral Validation Debug] Response Status: ${res.status} ${res.statusText}`);
    console.log(`[Mistral Validation Debug] Raw Body: ${rawText}`);
    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {}
      const rawModels: any[] = Array.isArray(data.data) ? data.data : [];
      let modelAccess = rawModels.map((m) => m.id).filter(Boolean).slice(0, 15);

      if (modelAccess.length === 0) {
        modelAccess = ['mistral-tiny', 'mistral-small', 'mistral-medium', 'mistral-large-latest'];
      }

      return {
        valid: true,
        provider: 'mistral',
        detectedProvider: detectedName,
        status: 'active',
        message: 'Mistral AI API key verified successfully via official Models API.',
        modelAccess,
        accountType: 'Mistral AI Developer Tier',
        validatedAt: now,
        latencyMs,
      };
    } else {
      let errData: any = {};
      try {
        errData = JSON.parse(rawText);
      } catch {}
      const errMsg = errData?.message || errData?.error?.message || rawText.slice(0, 300) || `HTTP ${res.status}: Invalid Mistral Key`;
      const reason = classifyErrorReason(res.status, errMsg);
      return {
        valid: false,
        provider: 'mistral',
        detectedProvider: detectedName,
        reason,
        status: 'invalid',
        message: `Mistral API (${res.status}): ${errMsg}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: now,
        latencyMs,
      };
    }
  } catch (err: any) {
    console.error(`[Mistral Validation Exception]:`, err);
    return {
      valid: false,
      provider: 'mistral',
      detectedProvider: detectedName,
      reason: 'Network Error',
      status: 'invalid',
      message: `Mistral network error: ${err.message || 'Failed to connect'}`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }
}

/**
 * Adapter 4: Validate OpenRouter API Key via Official Auth Key Endpoint
 */
export async function validateOpenRouterKey(apiKey: string): Promise<ValidationResponse> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  const detectedFormat = detectProviderKeyFormat(cleanKey) || 'openrouter';
  const detectedName = PROVIDER_DISPLAY_NAMES[detectedFormat] || 'OpenRouter';

  try {
    const res = await fetch('https://openrouter.ai/api/v1/auth/key', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        Accept: 'application/json',
      },
    });

    const rawText = await res.text();
    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      return {
        valid: true,
        provider: 'openrouter',
        detectedProvider: detectedName,
        status: 'active',
        message: 'OpenRouter API key verified successfully via official Key Auth API.',
        modelAccess: ['anthropic/claude-3.5-sonnet', 'google/gemini-2.5-flash', 'openai/gpt-4o'],
        accountType: 'OpenRouter Account',
        validatedAt: now,
        latencyMs,
      };
    } else {
      let errData: any = {};
      try { errData = JSON.parse(rawText); } catch {}
      const errMsg = errData?.error?.message || errData?.message || rawText.slice(0, 300) || `HTTP ${res.status}: Invalid OpenRouter Key`;
      const reason = classifyErrorReason(res.status, errMsg);
      return {
        valid: false,
        provider: 'openrouter',
        detectedProvider: detectedName,
        reason,
        status: 'invalid',
        message: `OpenRouter API (${res.status}): ${errMsg}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: now,
        latencyMs,
      };
    }
  } catch (err: any) {
    return {
      valid: false,
      provider: 'openrouter',
      detectedProvider: detectedName,
      reason: 'Network Error',
      status: 'invalid',
      message: `OpenRouter network error: ${err.message || 'Failed to connect'}`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }
}

/**
 * Adapter 5: Validate Groq Cloud API Key via Official Models Endpoint
 */
export async function validateGroqKey(apiKey: string): Promise<ValidationResponse> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  const detectedFormat = detectProviderKeyFormat(cleanKey) || 'groq';
  const detectedName = PROVIDER_DISPLAY_NAMES[detectedFormat] || 'Groq Cloud';

  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        Accept: 'application/json',
      },
    });

    const rawText = await res.text();
    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      let data: any = {};
      try { data = JSON.parse(rawText); } catch {}
      const rawModels: any[] = Array.isArray(data.data) ? data.data : [];
      let modelAccess = rawModels.map((m) => m.id).filter(Boolean).slice(0, 15);
      if (modelAccess.length === 0) {
        modelAccess = ['llama-3.3-70b-versatile', 'llama-3.2-11b-vision-preview'];
      }

      return {
        valid: true,
        provider: 'groq',
        detectedProvider: detectedName,
        status: 'active',
        message: 'Groq Cloud API key verified successfully via official Models API.',
        modelAccess,
        accountType: 'Groq Cloud Developer',
        validatedAt: now,
        latencyMs,
      };
    } else {
      let errData: any = {};
      try { errData = JSON.parse(rawText); } catch {}
      const errMsg = errData?.error?.message || errData?.message || rawText.slice(0, 300) || `HTTP ${res.status}: Invalid Groq Key`;
      const reason = classifyErrorReason(res.status, errMsg);
      return {
        valid: false,
        provider: 'groq',
        detectedProvider: detectedName,
        reason,
        status: 'invalid',
        message: `Groq Cloud API (${res.status}): ${errMsg}`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: now,
        latencyMs,
      };
    }
  } catch (err: any) {
    return {
      valid: false,
      provider: 'groq',
      detectedProvider: detectedName,
      reason: 'Network Error',
      status: 'invalid',
      message: `Groq Cloud network error: ${err.message || 'Failed to connect'}`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }
}

/**
 * Helper to execute validation for a specific provider adapter
 */
async function executeAdapter(providerKey: SupportedProvider, cleanApiKey: string): Promise<ValidationResponse> {
  switch (providerKey) {
    case 'gemini':
      return validateGeminiKey(cleanApiKey);
    case 'openai':
      return validateOpenAIKey(cleanApiKey);
    case 'mistral':
      return validateMistralKey(cleanApiKey);
    case 'openrouter':
      return validateOpenRouterKey(cleanApiKey);
    case 'groq':
      return validateGroqKey(cleanApiKey);
    default:
      return {
        valid: false,
        provider: providerKey,
        detectedProvider: 'Unknown',
        reason: 'Malformed API Key',
        status: 'invalid',
        message: `Unsupported AI provider target: '${providerKey}'.`,
        modelAccess: [],
        accountType: 'Unknown',
        validatedAt: new Date().toISOString(),
      };
  }
}

/**
 * Main Dispatcher Function for AI Provider Key Validation with Strict Mismatch Detection
 */
export async function validateAiProviderKey(
  apiKey: string,
  claimedProvider?: string
): Promise<ValidationResponse> {
  const now = new Date().toISOString();

  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    return {
      valid: false,
      provider: claimedProvider || 'unknown',
      detectedProvider: 'Unknown',
      reason: 'Malformed API Key',
      status: 'invalid',
      message: 'API key string cannot be empty.',
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }

  const cleanKey = apiKey.trim().replace(/^["']|["']$/g, '');
  const formatDetected = detectProviderKeyFormat(cleanKey);
  const targetProvider = (claimedProvider && claimedProvider !== 'auto' ? claimedProvider : formatDetected || 'gemini').toLowerCase() as SupportedProvider;

  const validProviders: SupportedProvider[] = ['gemini', 'openai', 'mistral', 'openrouter', 'groq'];
  if (!validProviders.includes(targetProvider)) {
    return {
      valid: false,
      provider: targetProvider,
      detectedProvider: 'Unknown',
      reason: 'Malformed API Key',
      status: 'invalid',
      message: `Unsupported provider '${targetProvider}'.`,
      modelAccess: [],
      accountType: 'Unknown',
      validatedAt: now,
    };
  }

  // Step 1: Check if format pattern clearly belongs to another provider
  if (formatDetected && formatDetected !== targetProvider) {
    const realProviderValidation = await executeAdapter(formatDetected, cleanKey);
    const suggestedName = PROVIDER_DISPLAY_NAMES[formatDetected] || formatDetected;
    const claimedName = PROVIDER_DISPLAY_NAMES[targetProvider] || targetProvider;

    return {
      valid: false,
      provider: targetProvider,
      detectedProvider: suggestedName,
      suggestedProvider: suggestedName,
      reason: 'Wrong Provider',
      status: 'invalid',
      message: realProviderValidation.valid
        ? `Wrong Provider: Selected '${claimedName}', but entered key verified successfully for '${suggestedName}'.`
        : `Wrong Provider: Selected '${claimedName}', but key format belongs to '${suggestedName}'.`,
      modelAccess: [],
      accountType: realProviderValidation.accountType || 'Unknown',
      validatedAt: now,
    };
  }

  // Step 2: Validate against target provider's official API
  const primaryResult = await executeAdapter(targetProvider, cleanKey);

  if (primaryResult.valid) {
    return primaryResult;
  }

  // Step 3: If primary validation failed, check if it succeeds on ANY other provider's official API to detect "Wrong Provider"
  const alternativeProviders: SupportedProvider[] = ['gemini', 'openai', 'mistral'];

  for (const alt of alternativeProviders) {
    if (alt === targetProvider) continue;
    try {
      const altResult = await executeAdapter(alt, cleanKey);
      if (altResult.valid) {
        const altName = PROVIDER_DISPLAY_NAMES[alt] || alt;
        const targetName = PROVIDER_DISPLAY_NAMES[targetProvider] || targetProvider;

        return {
          valid: false,
          provider: targetProvider,
          detectedProvider: altName,
          suggestedProvider: altName,
          reason: 'Wrong Provider',
          status: 'invalid',
          message: `Wrong Provider: Selected '${targetName}' failed, but key verified successfully for '${altName}'.`,
          modelAccess: [],
          accountType: altResult.accountType,
          validatedAt: now,
        };
      }
    } catch {
      // ignore transient errors
    }
  }

  return primaryResult;
}
