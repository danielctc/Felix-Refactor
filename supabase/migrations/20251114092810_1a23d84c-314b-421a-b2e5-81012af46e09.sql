-- Create report_layouts table for saving custom report layouts
CREATE TABLE IF NOT EXISTS public.report_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  page_structure JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_template BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Enable RLS
ALTER TABLE public.report_layouts ENABLE ROW LEVEL SECURITY;

-- Admins and superadmins can manage all layouts
CREATE POLICY "Admins can manage all report layouts"
  ON public.report_layouts
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- Users can manage their own layouts
CREATE POLICY "Users can manage their own report layouts"
  ON public.report_layouts
  FOR ALL
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

-- Users can view active templates
CREATE POLICY "Users can view templates"
  ON public.report_layouts
  FOR SELECT
  USING (is_template = true AND is_active = true);

-- Update RLS policies for report_components to ensure proper access
DROP POLICY IF EXISTS "Admins can manage all components" ON public.report_components;
DROP POLICY IF EXISTS "Users can manage components in their layouts" ON public.report_components;
DROP POLICY IF EXISTS "Users can view active components" ON public.report_components;

-- Recreate policies with proper checks
CREATE POLICY "Admins can manage all report components"
  ON public.report_components
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "Users can manage their own report components"
  ON public.report_components
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.report_layouts
      WHERE id = report_components.layout_id
      AND created_by = auth.uid()
    )
  );

CREATE POLICY "Users can view active report components"
  ON public.report_components
  FOR SELECT
  USING (is_active = true);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_report_layouts_updated_at ON public.report_layouts;
CREATE TRIGGER update_report_layouts_updated_at
  BEFORE UPDATE ON public.report_layouts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();