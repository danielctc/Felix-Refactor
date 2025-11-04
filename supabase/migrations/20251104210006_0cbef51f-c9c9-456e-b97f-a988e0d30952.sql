-- Create control_frame_templates table
CREATE TABLE IF NOT EXISTS public.control_frame_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  version TEXT NOT NULL,
  content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on control_frame_templates
ALTER TABLE public.control_frame_templates ENABLE ROW LEVEL SECURITY;

-- Create policies for control_frame_templates
CREATE POLICY "Admins can manage control frame templates"
ON public.control_frame_templates
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view active control frame templates"
ON public.control_frame_templates
FOR SELECT
TO authenticated
USING (is_active = true);

-- Add columns to app_settings table
ALTER TABLE public.app_settings
ADD COLUMN IF NOT EXISTS default_prompt_version TEXT,
ADD COLUMN IF NOT EXISTS default_control_frame_template_id UUID REFERENCES public.control_frame_templates(id) ON DELETE SET NULL;

-- Create trigger for updating updated_at on control_frame_templates
CREATE TRIGGER update_control_frame_templates_updated_at
BEFORE UPDATE ON public.control_frame_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_control_frame_templates_active ON public.control_frame_templates(is_active) WHERE is_active = true;