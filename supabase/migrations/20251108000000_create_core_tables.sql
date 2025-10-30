-- Create helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Partner table
CREATE TABLE public.partner (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  website TEXT,
  logo_url TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE UNIQUE INDEX partner_slug_idx ON public.partner (slug);
CREATE INDEX partner_status_idx ON public.partner (status);
CREATE INDEX partner_created_at_idx ON public.partner (created_at DESC);

CREATE TRIGGER set_partner_updated_at
BEFORE UPDATE ON public.partner
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.partner ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partners are viewable by authenticated users"
  ON public.partner
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Admins can manage partners"
  ON public.partner
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'prompt'
  ) THEN
    BEGIN
      ALTER TABLE public.prompt
        ADD CONSTRAINT prompt_tenant_id_fkey
        FOREIGN KEY (tenant_id)
        REFERENCES public.partner(id)
        ON DELETE CASCADE;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- Dashboard table
CREATE TABLE public.dashboard (
  slug TEXT PRIMARY KEY,
  tenant_id UUID REFERENCES public.partner(id) ON DELETE SET NULL,
  hash TEXT NOT NULL,
  c1_response JSONB NOT NULL,
  prompt_version INTEGER NOT NULL,
  prompt_sha256 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX dashboard_tenant_idx ON public.dashboard (tenant_id);
CREATE INDEX dashboard_hash_idx ON public.dashboard (hash);
CREATE INDEX dashboard_created_at_idx ON public.dashboard (created_at DESC);

CREATE TRIGGER set_dashboard_updated_at
BEFORE UPDATE ON public.dashboard
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.dashboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dashboards are viewable by authenticated users"
  ON public.dashboard
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Admins can manage dashboards"
  ON public.dashboard
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Report table
CREATE TABLE public.report (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  tenant_id UUID REFERENCES public.partner(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  summary TEXT,
  content JSONB,
  prompt_version INTEGER,
  prompt_sha256 TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX report_slug_idx ON public.report (slug);
CREATE INDEX report_tenant_idx ON public.report (tenant_id);
CREATE INDEX report_status_idx ON public.report (status);
CREATE INDEX report_created_at_idx ON public.report (created_at DESC);

CREATE TRIGGER set_report_updated_at
BEFORE UPDATE ON public.report
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.report ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reports are viewable by authenticated users"
  ON public.report
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Admins can manage reports"
  ON public.report
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Analytics events table
CREATE TABLE public.analytics_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.partner(id) ON DELETE SET NULL,
  event TEXT NOT NULL,
  report_slug TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX analytics_event_tenant_idx ON public.analytics_event (tenant_id);
CREATE INDEX analytics_event_event_idx ON public.analytics_event (event);
CREATE INDEX analytics_event_report_slug_idx ON public.analytics_event (report_slug);
CREATE INDEX analytics_event_created_at_idx ON public.analytics_event (created_at DESC);

ALTER TABLE public.analytics_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Analytics events are viewable by authenticated users"
  ON public.analytics_event
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Admins can manage analytics events"
  ON public.analytics_event
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
