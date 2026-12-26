-- =========================================================================
-- METAEXPRESS SUPABASE MIGRATION (PRODUCTION HARDENED)
-- Tables: public.user_api_keys & public.subscriptions
-- =========================================================================
-- SECURITY NOTICE ON API KEY ENCRYPTION:
-- Sensitive API keys should be encrypted at rest. 
-- Recommended approach: Encrypt raw keys using Supabase Vault, pgcrypto,
-- or application-level AES-256-GCM before writing to the api_key column.
-- =========================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Helper Function for Admin Access Checks (Security Definer prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin_or_super_admin(lookup_uid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = lookup_uid
    AND (role = 'admin' OR role = 'super_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Create public.user_api_keys Table
CREATE TABLE IF NOT EXISTS public.user_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  api_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_valid BOOLEAN NOT NULL DEFAULT true,
  last_validated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT user_api_keys_user_provider_unique UNIQUE (user_id, provider),
  CONSTRAINT user_api_keys_provider_check CHECK (provider IN ('gemini', 'openai', 'mistral'))
);

-- 4. Create public.subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  plan TEXT NOT NULL DEFAULT 'Free',
  status TEXT NOT NULL DEFAULT 'active',
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  is_lifetime BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT subscriptions_status_check CHECK (status IN ('active', 'expired', 'cancelled', 'paused'))
);

-- 5. Create Performance Indexes
CREATE INDEX IF NOT EXISTS idx_user_api_keys_user_id ON public.user_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_user_api_keys_provider ON public.user_api_keys(provider);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

-- 6. Grant API Access Permissions (Strictly Authenticated & Service Role - NO ANON ACCESS)
REVOKE ALL ON TABLE public.user_api_keys FROM anon;
REVOKE ALL ON TABLE public.subscriptions FROM anon;

GRANT ALL ON TABLE public.user_api_keys TO authenticated, service_role;
GRANT ALL ON TABLE public.subscriptions TO authenticated, service_role;

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.user_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- 8. Idempotent RLS Policies for public.user_api_keys

DROP POLICY IF EXISTS "user_api_keys_select_policy" ON public.user_api_keys;
DROP POLICY IF EXISTS "user_api_keys_insert_policy" ON public.user_api_keys;
DROP POLICY IF EXISTS "user_api_keys_update_policy" ON public.user_api_keys;
DROP POLICY IF EXISTS "user_api_keys_delete_policy" ON public.user_api_keys;

-- SELECT: Normal users read own rows; Admin/Super Admin full read access
CREATE POLICY "user_api_keys_select_policy"
ON public.user_api_keys FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- INSERT: Normal users insert own rows; Admin/Super Admin full insert access
CREATE POLICY "user_api_keys_insert_policy"
ON public.user_api_keys FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- UPDATE: Normal users update own rows; Admin/Super Admin full update access
CREATE POLICY "user_api_keys_update_policy"
ON public.user_api_keys FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- DELETE: Normal users delete own rows; Admin/Super Admin full delete access
CREATE POLICY "user_api_keys_delete_policy"
ON public.user_api_keys FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- 9. Idempotent RLS Policies for public.subscriptions

DROP POLICY IF EXISTS "subscriptions_select_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_insert_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_update_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_delete_policy" ON public.subscriptions;

-- SELECT: Normal users read own rows; Admin/Super Admin full read access
CREATE POLICY "subscriptions_select_policy"
ON public.subscriptions FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- INSERT: Normal users insert own rows; Admin/Super Admin full insert access
CREATE POLICY "subscriptions_insert_policy"
ON public.subscriptions FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- UPDATE: Normal users update own rows; Admin/Super Admin full update access
CREATE POLICY "subscriptions_update_policy"
ON public.subscriptions FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- DELETE: Normal users delete own rows; Admin/Super Admin full delete access
CREATE POLICY "subscriptions_delete_policy"
ON public.subscriptions FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_admin_or_super_admin(auth.uid())
);

-- 10. Automated updated_at Trigger Setup
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_api_keys_updated_at ON public.user_api_keys;
CREATE TRIGGER update_user_api_keys_updated_at
  BEFORE UPDATE ON public.user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
