-- Create custom_wizards table for storing dynamic wizard definitions
CREATE TABLE IF NOT EXISTS public.custom_wizards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT UNIQUE NOT NULL,
  practice_area TEXT,
  technology TEXT,
  wizard_type TEXT NOT NULL CHECK (wizard_type IN ('practice', 'technology', 'vendor', 'agile')),
  form_schema JSONB NOT NULL DEFAULT '{"fields": [], "sections": []}'::jsonb,
  system_prompt TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.custom_wizards ENABLE ROW LEVEL SECURITY;

-- Admins can manage all custom wizards
CREATE POLICY "Admins can manage custom wizards" 
ON public.custom_wizards 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Users can view published wizards
CREATE POLICY "Users can view published wizards" 
ON public.custom_wizards 
FOR SELECT 
USING (
  is_published = true 
  AND is_active = true 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() 
    AND status = 'active'::profile_status
  )
);

-- Create updated_at trigger
CREATE TRIGGER update_custom_wizards_updated_at
BEFORE UPDATE ON public.custom_wizards
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for lookups
CREATE INDEX idx_custom_wizards_slug ON public.custom_wizards(slug);
CREATE INDEX idx_custom_wizards_practice_area ON public.custom_wizards(practice_area) WHERE practice_area IS NOT NULL;
CREATE INDEX idx_custom_wizards_technology ON public.custom_wizards(technology) WHERE technology IS NOT NULL;