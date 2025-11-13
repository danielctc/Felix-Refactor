-- Create report_layouts table for bento grid layouts
CREATE TABLE IF NOT EXISTS public.report_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  page_structure JSONB NOT NULL DEFAULT '{"columns": 12, "components": []}'::jsonb,
  is_template BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Create report_components table for individual layout components
CREATE TABLE IF NOT EXISTS public.report_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  layout_id UUID REFERENCES public.report_layouts(id) ON DELETE CASCADE,
  component_type TEXT NOT NULL,
  component_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  data_source JSONB DEFAULT '{}'::jsonb,
  grid_position JSONB NOT NULL DEFAULT '{"col_span": 6, "row_span": 1, "order": 0}'::jsonb,
  styling JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create model_strategies table (admin-only, hidden from users)
CREATE TABLE IF NOT EXISTS public.model_strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL,
  strategy TEXT NOT NULL,
  is_default BOOLEAN DEFAULT false,
  performance_score NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(report_type, is_default)
);

-- Extend report table with layout fields
ALTER TABLE public.report 
ADD COLUMN IF NOT EXISTS layout_id UUID REFERENCES public.report_layouts(id),
ADD COLUMN IF NOT EXISTS layout_version TEXT,
ADD COLUMN IF NOT EXISTS generation_strategy TEXT DEFAULT 'auto';

-- Enable RLS
ALTER TABLE public.report_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_strategies ENABLE ROW LEVEL SECURITY;

-- RLS Policies for report_layouts
CREATE POLICY "Users can view active layouts"
  ON public.report_layouts FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can create layouts"
  ON public.report_layouts FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own layouts"
  ON public.report_layouts FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Admins can manage all layouts"
  ON public.report_layouts FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- RLS Policies for report_components
CREATE POLICY "Users can view active components"
  ON public.report_components FOR SELECT
  USING (is_active = true);

CREATE POLICY "Users can manage components in their layouts"
  ON public.report_components FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.report_layouts
      WHERE report_layouts.id = report_components.layout_id
      AND report_layouts.created_by = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all components"
  ON public.report_components FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- RLS Policies for model_strategies (admin-only)
CREATE POLICY "Admins can manage model strategies"
  ON public.model_strategies FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_report_layouts_updated_at
  BEFORE UPDATE ON public.report_layouts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_report_components_updated_at
  BEFORE UPDATE ON public.report_components
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_model_strategies_updated_at
  BEFORE UPDATE ON public.model_strategies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default model strategies (hidden from users)
INSERT INTO public.model_strategies (report_type, strategy, is_default, performance_score)
VALUES 
  ('vendor', 'hybrid', true, 0),
  ('technology', 'hybrid', true, 0),
  ('practice', 'hybrid', true, 0),
  ('comparison', 'hybrid', true, 0)
ON CONFLICT DO NOTHING;