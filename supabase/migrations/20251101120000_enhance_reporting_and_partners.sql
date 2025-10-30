-- Ensure dashboard cache entries can be marked stale
ALTER TABLE public.dashboard
  ADD COLUMN IF NOT EXISTS is_stale boolean DEFAULT false;

-- Store hashed IPs for analytics events when available
ALTER TABLE public.analytics_event
  ADD COLUMN IF NOT EXISTS ip_hash bytea;

-- Create report table for generated PDFs
CREATE TABLE IF NOT EXISTS public.report (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  tenant_id uuid,
  stored_path text NOT NULL,
  file_status text DEFAULT 'ready',
  file_sha256 text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.report ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Service role full access on report"
  ON public.report
  FOR ALL
  USING (true);

CREATE INDEX IF NOT EXISTS idx_report_slug ON public.report(slug);
CREATE INDEX IF NOT EXISTS idx_report_tenant ON public.report(tenant_id, created_at DESC);

-- Create partner table for related partner listings
CREATE TABLE IF NOT EXISTS public.partner (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  website text,
  domain text,
  logo_url text,
  summary text,
  regions text[],
  industries text[],
  tech_tags text[],
  certifications jsonb,
  verified_level text CHECK (verified_level IN ('listed', 'domain_verified', 'certified')) DEFAULT 'listed',
  tier text CHECK (tier IN ('free', 'featured')) DEFAULT 'free',
  status text CHECK (status IN ('pending', 'published', 'rejected')) DEFAULT 'pending',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.partner ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Service role full access on partner"
  ON public.partner
  FOR ALL
  USING (true);

CREATE INDEX IF NOT EXISTS idx_partner_status_updated_at ON public.partner(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_tier ON public.partner(tier);

