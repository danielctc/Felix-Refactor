-- Create report versions table to track full content snapshots
CREATE TABLE IF NOT EXISTS public.report_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL,
  report_slug TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  title TEXT,
  content JSONB,
  report_type TEXT,
  detail_level TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  change_description TEXT,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create index for faster lookups
CREATE INDEX idx_report_versions_report_id ON public.report_versions(report_id);
CREATE INDEX idx_report_versions_slug ON public.report_versions(report_slug);
CREATE INDEX idx_report_versions_created_at ON public.report_versions(created_at DESC);

-- Enable RLS
ALTER TABLE public.report_versions ENABLE ROW LEVEL SECURITY;

-- Admins can view all versions
CREATE POLICY "Admins can view all report versions"
  ON public.report_versions
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'superadmin'::app_role)
  );

-- Users can view versions of their own reports
CREATE POLICY "Users can view their own report versions"
  ON public.report_versions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.report
      WHERE report.id = report_versions.report_id
      AND report.user_id = auth.uid()
    )
  );

-- Service role can insert versions
CREATE POLICY "Service role can insert versions"
  ON public.report_versions
  FOR INSERT
  WITH CHECK (true);

-- Function to create a version snapshot before update
CREATE OR REPLACE FUNCTION public.create_report_version()
RETURNS TRIGGER AS $$
DECLARE
  next_version INTEGER;
BEGIN
  -- Get the next version number
  SELECT COALESCE(MAX(version_number), 0) + 1
  INTO next_version
  FROM public.report_versions
  WHERE report_id = OLD.id;

  -- Insert the old version as a snapshot
  INSERT INTO public.report_versions (
    report_id,
    report_slug,
    version_number,
    title,
    content,
    report_type,
    detail_level,
    created_by,
    change_description
  ) VALUES (
    OLD.id,
    OLD.slug,
    next_version,
    OLD.title,
    OLD.content,
    OLD.report_type,
    OLD.detail_level,
    auth.uid(),
    'Auto-saved before update'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-create versions on report update
CREATE TRIGGER create_report_version_on_update
  BEFORE UPDATE OF content, title, report_type, detail_level
  ON public.report
  FOR EACH ROW
  WHEN (OLD.content IS DISTINCT FROM NEW.content OR 
        OLD.title IS DISTINCT FROM NEW.title OR
        OLD.report_type IS DISTINCT FROM NEW.report_type OR
        OLD.detail_level IS DISTINCT FROM NEW.detail_level)
  EXECUTE FUNCTION public.create_report_version();