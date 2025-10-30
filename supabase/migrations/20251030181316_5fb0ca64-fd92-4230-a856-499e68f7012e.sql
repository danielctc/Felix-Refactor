-- Create prompt table for storing AI system prompts
CREATE TABLE public.prompt (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  sha256 text NOT NULL,
  content text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('global', 'tenant')),
  tenant_id uuid,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.prompt ENABLE ROW LEVEL SECURITY;

-- Service role needs full access for edge functions
CREATE POLICY "Service role full access on prompt"
  ON public.prompt
  FOR ALL
  USING (true);

-- Create dashboard table for caching generated reports
CREATE TABLE public.dashboard (
  slug text PRIMARY KEY,
  tenant_id uuid,
  c1_response jsonb NOT NULL,
  hash text NOT NULL,
  prompt_version text,
  prompt_sha256 text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.dashboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access on dashboard"
  ON public.dashboard
  FOR ALL
  USING (true);

-- Create analytics_event table for tracking user activity
CREATE TABLE public.analytics_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  user_id uuid NOT NULL,
  session_id uuid,
  event text NOT NULL,
  route text,
  report_slug text,
  partner_id uuid,
  vendor text,
  tech_tags text[],
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.analytics_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access on analytics_event"
  ON public.analytics_event
  FOR ALL
  USING (true);

-- Add indexes for common queries
CREATE INDEX idx_prompt_active ON public.prompt(is_active, scope, created_at DESC);
CREATE INDEX idx_dashboard_slug ON public.dashboard(slug);
CREATE INDEX idx_analytics_user_event ON public.analytics_event(user_id, event, created_at DESC);
CREATE INDEX idx_analytics_tenant ON public.analytics_event(tenant_id, created_at DESC);