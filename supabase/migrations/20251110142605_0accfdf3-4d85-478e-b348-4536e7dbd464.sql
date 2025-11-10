-- Add imagery slot columns to app_settings
ALTER TABLE public.app_settings 
ADD COLUMN IF NOT EXISTS customer_logo_url text,
ADD COLUMN IF NOT EXISTS reports_sidebar_image_url text,
ADD COLUMN IF NOT EXISTS partners_sidebar_image_url text,
ADD COLUMN IF NOT EXISTS wizard_completion_image_url text;