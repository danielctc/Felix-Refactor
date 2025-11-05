-- Create reference_sources table for managing URLs that always get included in reports
CREATE TABLE public.reference_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  description TEXT,
  auto_include BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,
  tags TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.reference_sources ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Admins can manage reference sources"
ON public.reference_sources
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view active reference sources"
ON public.reference_sources
FOR SELECT
TO authenticated
USING (is_active = true);

-- Trigger for updated_at
CREATE TRIGGER update_reference_sources_updated_at
BEFORE UPDATE ON public.reference_sources
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for querying active sources
CREATE INDEX idx_reference_sources_active 
ON public.reference_sources(is_active, auto_include, priority DESC);

-- Insert default CompareTheCloud reference
INSERT INTO public.reference_sources (name, domain, description, auto_include, priority, tags)
VALUES (
  'Compare the Cloud',
  'comparethecloud.net',
  'Official Compare the Cloud blog and articles',
  true,
  100,
  ARRAY['blog', 'official', 'technology']
);