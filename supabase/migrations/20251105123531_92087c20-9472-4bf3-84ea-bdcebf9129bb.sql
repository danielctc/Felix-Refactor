-- Add video_guide_url and hero_video_url to app_settings table
ALTER TABLE public.app_settings
ADD COLUMN video_guide_url text,
ADD COLUMN hero_video_url text;