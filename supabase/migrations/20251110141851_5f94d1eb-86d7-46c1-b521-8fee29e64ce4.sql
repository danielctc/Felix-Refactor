-- Create table for report type visual assets
CREATE TABLE IF NOT EXISTS public.report_type_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL UNIQUE,
  image_url TEXT,
  thumbnail_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.report_type_assets ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view report type assets
CREATE POLICY "Anyone can view report type assets"
  ON public.report_type_assets
  FOR SELECT
  USING (true);

-- Policy: Only admins can manage report type assets
CREATE POLICY "Admins can manage report type assets"
  ON public.report_type_assets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_report_type_assets_updated_at
  BEFORE UPDATE ON public.report_type_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default entries for each report type
INSERT INTO public.report_type_assets (report_type, description) VALUES
  ('technology', 'Technology and software evaluation reports'),
  ('practice', 'Practice and methodology reports'),
  ('comparison', 'Comparison and analysis reports'),
  ('vendor', 'Vendor assessment reports'),
  ('practice-agile', 'Agile transformation reports'),
  ('practice-devops', 'DevOps and CI/CD reports'),
  ('practice-security', 'Security and compliance reports'),
  ('practice-cloud', 'Cloud strategy reports'),
  ('practice-data', 'Data and analytics reports')
ON CONFLICT (report_type) DO NOTHING;