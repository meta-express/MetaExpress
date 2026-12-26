import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Helper to sanitize environment variable strings
function sanitizeEnv(val: string | undefined | null): string {
  if (!val) return '';
  return val.trim().replace(/^['"]|['"]$/g, '');
}

// Helper to validate valid HTTP or HTTPS URL
export function isValidHttpUrl(urlStr: string): boolean {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveSupabaseEnv(): { supabaseUrl: string; supabaseAnonKey: string } {
  let url = sanitizeEnv(import.meta.env.VITE_SUPABASE_URL);
  let key = sanitizeEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);

  // Detect and fix accidentally swapped URL and Key
  const urlLooksLikeKey = url.startsWith('eyJ') || url.startsWith('sb_publishable') || url.length > 100;
  const keyLooksLikeUrl = key.startsWith('http://') || key.startsWith('https://') || key.includes('.supabase.co');

  if (urlLooksLikeKey || keyLooksLikeUrl) {
    console.warn('Detected swapped Supabase URL and Anon Key in environment variables. Swapping back to correct mapping.');
    const temp = url;
    url = key;
    key = temp;
  }

  // Prepend https:// if user provided `project-ref.supabase.co` without protocol
  if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
    if (url.includes('.supabase.co') || url.includes('.')) {
      url = `https://${url}`;
    }
  }

  // Filter placeholders
  if (url === 'YOUR_SUPABASE_URL' || url === 'https://YOUR_SUPABASE_URL') url = '';
  if (key === 'YOUR_SUPABASE_ANON_KEY') key = '';

  // Ensure base URL ONLY (strip path components like /rest/v1, /auth/v1, or trailing slashes)
  if (url) {
    try {
      const parsed = new URL(url);
      url = parsed.origin;
    } catch {
      url = url.replace(/\/+$/, '').replace(/\/(rest|auth)(\/v\d+)?$/i, '');
    }
  }

  // Block service_role key or secret key usage on client side
  if (key.includes('service_role') || key.startsWith('sb_secret') || key.includes('sb_secret')) {
    console.error('CRITICAL SECURITY ERROR: Supabase secret/service_role key detected in client environment variables. Blocking usage.');
    key = '';
  }

  return { supabaseUrl: url, supabaseAnonKey: key };
}

const { supabaseUrl, supabaseAnonKey } = resolveSupabaseEnv();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  isValidHttpUrl(supabaseUrl)
);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      }
    });
  } catch (err) {
    console.warn('Failed to initialize Supabase client:', err);
    clientInstance = null;
  }
}

export const supabase = clientInstance;

export function getSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase client is not initialized. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in project environment variables.'
    );
  }
  return supabase;
}

export default supabase;

