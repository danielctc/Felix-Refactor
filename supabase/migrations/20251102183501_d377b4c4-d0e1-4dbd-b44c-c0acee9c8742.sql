-- Create app_settings table for storing global application settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login_url text DEFAULT '/auth',
  hero_image_url text,
  hero_image_alt text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "App settings are readable by everyone" ON public.app_settings;
DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;

-- Allow anyone to read app settings
CREATE POLICY "App settings are readable by everyone"
  ON public.app_settings
  FOR SELECT
  USING (true);

-- Only admins can manage app settings  
CREATE POLICY "Admins can manage app settings"
  ON public.app_settings
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Insert default settings
INSERT INTO public.app_settings (login_url, hero_image_url, hero_image_alt)
VALUES (
  '/auth',
  'https://placehold.co/600x400',
  'Canvas Lens hero image'
);