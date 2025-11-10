-- Create table for bento layout configuration
CREATE TABLE IF NOT EXISTS public.bento_layout (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id text NOT NULL UNIQUE,
  display_order integer NOT NULL,
  label text NOT NULL,
  grid_span text NOT NULL,
  content_type text NOT NULL,
  description text,
  route text NOT NULL,
  edit_route text,
  has_content boolean DEFAULT true,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.bento_layout ENABLE ROW LEVEL SECURITY;

-- Admins can manage bento layout
CREATE POLICY "Admins can manage bento layout"
ON public.bento_layout
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Everyone can view bento layout
CREATE POLICY "Everyone can view active bento layout"
ON public.bento_layout
FOR SELECT
TO authenticated
USING (is_active = true);

-- Create trigger for updated_at
CREATE TRIGGER update_bento_layout_updated_at
BEFORE UPDATE ON public.bento_layout
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default bento layout configuration
INSERT INTO public.bento_layout (component_id, display_order, label, grid_span, content_type, description, route, edit_route, has_content) VALUES
('hero-welcome', 1, 'Hero Welcome', 'lg:col-span-7 lg:row-span-2', 'hero', 'Main dashboard hero with welcome message and video guide trigger', '/home', '/admin/settings', true),
('hero-video', 2, 'Hero Video/Image', 'lg:col-span-5 lg:row-span-2', 'image', 'Primary hero artwork or video with analyst walkthrough caption', '/home', '/admin/settings', true),
('evidence-runway', 3, 'Evidence Runway Image', 'lg:col-span-5', 'image', 'Secondary imagery showcasing evidence tracking features', '/home', '/admin/settings', true),
('quick-start-templates', 4, 'Quick Start Templates', 'lg:col-span-7 lg:row-span-2', 'templates', 'Featured quick start templates and report type shortcuts', '/home', '/admin/quick-start-templates', true),
('analyst-pick', 5, 'Analyst Pick Reports', 'lg:col-span-7', 'reports', 'Curated featured reports marked as analyst picks', '/home', '/reports', true),
('analytics-snapshot', 6, 'Analytics Snapshot', 'lg:col-span-5', 'analytics', 'Workspace activity metrics and report generation trends', '/home', '/admin/analytics', true),
('community-pick', 7, 'Community Pick Reports', 'lg:col-span-7', 'reports', 'Community-selected featured reports', '/home', '/reports', true),
('getting-started', 8, 'Getting Started Resources', 'lg:col-span-5', 'links', 'Quick access links to main app sections and documentation', '/home', NULL, true),
('recent-reports', 9, 'Recent Reports', 'lg:col-span-7', 'reports', 'Recently created reports from workspace', '/home', '/reports', true),
('partner-spotlight', 10, 'Partner Spotlight Ad', 'lg:col-span-5', 'ad', 'Sponsored partner advertisement placement', '/home', '/admin/advertisements', true);

-- Create index for faster ordering queries
CREATE INDEX idx_bento_layout_display_order ON public.bento_layout(display_order);
CREATE INDEX idx_bento_layout_component_id ON public.bento_layout(component_id);