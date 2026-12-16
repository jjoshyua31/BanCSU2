-- Apply to the BanCSU database using its owner before deploying the API.
BEGIN;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS supabase_uid uuid;
CREATE UNIQUE INDEX IF NOT EXISTS bancsu_supabase_uid ON public.users(supabase_uid);
CREATE UNIQUE INDEX IF NOT EXISTS bancsu_email_ci ON public.users(lower(email));
-- These tables belong to NestJS. The browser must never access them via PostgREST.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname=r) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.users, public.accounts, public.transactions, public.requests, public.loans, public.settings, public.audit_log FROM %I',r);
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.users, public.accounts, public.transactions, public.requests, public.loans, public.settings, public.audit_log FROM PUBLIC;
COMMIT;
