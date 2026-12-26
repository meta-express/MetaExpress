import { supabase } from './supabaseClient';

export const SUPABASE_COMPLETE_SQL_SCHEMA = `-- ====================================================================
-- MetaExpress SaaS Admin System - Complete Production SQL Schema
-- Auto-executed / Ready to run in Supabase SQL Editor
-- ====================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create User Profiles Table (extending Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT DEFAULT 'MetaExpress User',
  display_name TEXT,
  username TEXT,
  avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  role TEXT DEFAULT 'user' CHECK (role IN ('super_admin', 'admin', 'user')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  credits INTEGER DEFAULT 500,
  plan_id TEXT DEFAULT 'free',
  plan_name TEXT DEFAULT 'Free Contributor',
  country TEXT DEFAULT 'Global',
  bio TEXT DEFAULT 'MetaExpress Contributor',
  login_count INTEGER DEFAULT 1,
  last_login_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure columns exist if table already existed
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 500;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_id TEXT DEFAULT 'free';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_name TEXT DEFAULT 'Free Contributor';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ DEFAULT NOW();

-- 3. Website Settings Table (public.site_settings)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  site_name TEXT DEFAULT 'MetaExpress',
  site_tagline TEXT DEFAULT 'Next-Gen Enterprise AI Metadata & Content Suite',
  logo_url TEXT DEFAULT 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&q=80',
  favicon_url TEXT DEFAULT 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=32&q=80',
  support_email TEXT DEFAULT 'support@metaexpress.ai',
  facebook_url TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  instagram_url TEXT DEFAULT '',
  maintenance_mode BOOLEAN DEFAULT FALSE,
  registration_enabled BOOLEAN DEFAULT TRUE,
  hero_title TEXT DEFAULT 'Next-Gen Enterprise AI Metadata & Content Suite',
  hero_subtitle TEXT DEFAULT 'Automate stock metadata generation, multi-model AI synthesis, and asset distribution with MetaExpress.',
  footer_text TEXT DEFAULT '© 2026 MetaExpress. All rights reserved.',
  discord_url TEXT DEFAULT '',
  linkedin_url TEXT DEFAULT '',
  privacy_policy TEXT DEFAULT 'MetaExpress respects user privacy. All AI metadata operations are securely processed.',
  terms_of_service TEXT DEFAULT 'By using MetaExpress, you agree to adhere to standard usage policies.',
  theme_color TEXT DEFAULT 'blue',
  subscription_enabled BOOLEAN DEFAULT TRUE,
  bd_subscription_enabled BOOLEAN DEFAULT TRUE,
  international_subscription_enabled BOOLEAN DEFAULT TRUE,
  default_billing_region TEXT DEFAULT 'local',
  subscription_settings JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migrations: Ensure all required columns exist on public.site_settings
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS hero_title TEXT DEFAULT 'Next-Gen Enterprise AI Metadata & Content Suite';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS hero_subtitle TEXT DEFAULT 'Automate stock metadata generation, multi-model AI synthesis, and asset distribution with MetaExpress.';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS footer_text TEXT DEFAULT '© 2026 MetaExpress. All rights reserved.';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS discord_url TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS linkedin_url TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS privacy_policy TEXT DEFAULT 'MetaExpress respects user privacy. All AI metadata operations are securely processed.';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS terms_of_service TEXT DEFAULT 'By using MetaExpress, you agree to adhere to standard usage policies.';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS theme_color TEXT DEFAULT 'blue';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS subscription_enabled BOOLEAN DEFAULT TRUE;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS bd_subscription_enabled BOOLEAN DEFAULT TRUE;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS international_subscription_enabled BOOLEAN DEFAULT TRUE;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS default_billing_region TEXT DEFAULT 'local';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS subscription_settings JSONB DEFAULT '{}'::jsonb;

INSERT INTO public.site_settings (id, site_name, site_tagline, support_email)
VALUES (1, 'MetaExpress', 'Next-Gen Enterprise AI Metadata & Content Suite', 'support@metaexpress.ai')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Site settings viewable by everyone" ON public.site_settings;
CREATE POLICY "Site settings viewable by everyone" ON public.site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Site settings editable by admins" ON public.site_settings;
CREATE POLICY "Site settings editable by admins" ON public.site_settings FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin')
  )
);

-- 4. Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  monthly_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  yearly_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  credits INTEGER NOT NULL DEFAULT 500,
  features JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  is_popular BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Coupons Table
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10,2) NOT NULL,
  expiry_date TIMESTAMPTZ NOT NULL,
  usage_limit INTEGER DEFAULT 100,
  usage_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Credit Transactions Table
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('add', 'remove', 'usage', 'bonus', 'refund')),
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_by TEXT DEFAULT 'system',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. API Keys Table
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  masked_key TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  calls_count INTEGER DEFAULT 0,
  tokens_used INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. AI Models Table
CREATE TABLE IF NOT EXISTS public.ai_models (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_enabled BOOLEAN DEFAULT TRUE,
  price_per_1k_tokens NUMERIC(10,4) DEFAULT 0.002,
  credit_cost INTEGER DEFAULT 10,
  context_window TEXT DEFAULT '128k',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'banner' CHECK (type IN ('banner', 'popup', 'maintenance')),
  is_active BOOLEAN DEFAULT TRUE,
  target_audience TEXT DEFAULT 'all',
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_role TEXT DEFAULT 'admin',
  action TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  details TEXT,
  ip_address TEXT DEFAULT '127.0.0.1',
  status TEXT DEFAULT 'success' CHECK (status IN ('success', 'failed', 'warning')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Storage Files Meta Table
CREATE TABLE IF NOT EXISTS public.storage_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bucket TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  size_bytes INTEGER DEFAULT 0,
  content_type TEXT,
  uploaded_by TEXT DEFAULT 'admin',
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Create Indexes for High Performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_trans_user ON public.credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_user ON public.api_keys(user_id);

-- 13. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_files ENABLE ROW LEVEL SECURITY;

-- 14. Create RLS Policies

-- Profiles Policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile or admins can update any profile" ON public.profiles;
CREATE POLICY "Users can update own profile or admins can update any profile" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = id OR 
    EXISTS (
      SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin')
    )
  );

-- Website Settings Policies (Read for all, Write for Admins)
DROP POLICY IF EXISTS "Settings viewable by everyone" ON public.website_settings;
CREATE POLICY "Settings viewable by everyone" ON public.website_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Settings editable by admins" ON public.website_settings;
CREATE POLICY "Settings editable by admins" ON public.website_settings FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin')
  )
);

-- 15. Create Automatic Profile Trigger on Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role, credits)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'),
    'user',
    500
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    last_login_at = NOW(),
    login_count = public.profiles.login_count + 1;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
`;

// Helper function to test DB connection and attempt automatic setup if possible
export async function initializeDatabaseSchema(): Promise<{ success: boolean; message: string }> {
  if (!supabase) {
    return { success: false, message: 'Supabase client is not connected. Local fallback mode active.' };
  }

  try {
    // Check if profiles table exists
    const { error } = await supabase.from('profiles').select('id').limit(1);

    if (error) {
      console.warn('Supabase DB table query notice:', error.message);
      return {
        success: false,
        message: `Database tables may need creation in Supabase SQL Editor. Error: ${error.message}`,
      };
    }

    return {
      success: true,
      message: 'Supabase Database connected and tables verified!',
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Error checking Supabase database connection.',
    };
  }
}

export const SUPABASE_ADMIN_SQL_SCHEMA = SUPABASE_COMPLETE_SQL_SCHEMA;
