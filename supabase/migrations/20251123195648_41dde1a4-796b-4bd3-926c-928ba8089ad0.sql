-- Create guide sections table
CREATE TABLE public.guide_sections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create guide pages table
CREATE TABLE public.guide_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  section_id UUID REFERENCES public.guide_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  content TEXT NOT NULL,
  video_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(section_id, slug)
);

-- Enable RLS
ALTER TABLE public.guide_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guide_pages ENABLE ROW LEVEL SECURITY;

-- Public read access for active guides
CREATE POLICY "Anyone can view active guide sections"
  ON public.guide_sections FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can view active guide pages"
  ON public.guide_pages FOR SELECT
  USING (is_active = true);

-- Admin full access (authenticated users with admin role)
CREATE POLICY "Authenticated users can manage guide sections"
  ON public.guide_sections FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage guide pages"
  ON public.guide_pages FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Create indexes for performance
CREATE INDEX idx_guide_sections_slug ON public.guide_sections(slug);
CREATE INDEX idx_guide_sections_order ON public.guide_sections(display_order);
CREATE INDEX idx_guide_pages_section ON public.guide_pages(section_id);
CREATE INDEX idx_guide_pages_slug ON public.guide_pages(slug);
CREATE INDEX idx_guide_pages_order ON public.guide_pages(display_order);

-- Create trigger for updated_at
CREATE TRIGGER update_guide_sections_updated_at
  BEFORE UPDATE ON public.guide_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_guide_pages_updated_at
  BEFORE UPDATE ON public.guide_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample section and page
INSERT INTO public.guide_sections (title, slug, description, display_order) VALUES
  ('Getting Started', 'getting-started', 'Learn the basics of using Canvas Lens', 1),
  ('Features', 'features', 'Explore all the features available', 2);

INSERT INTO public.guide_pages (section_id, title, slug, content, display_order) VALUES
  (
    (SELECT id FROM public.guide_sections WHERE slug = 'getting-started'),
    'Welcome',
    'welcome',
    '# Welcome to Canvas Lens

Canvas Lens is a powerful platform for analyzing technology landscapes and generating comprehensive reports.

## Quick Start

1. Navigate to the Reports section
2. Create a new report using one of our templates
3. Customize your report with rich data and visualizations

## Need Help?

Check out our other guide pages or contact support.',
    1
  );