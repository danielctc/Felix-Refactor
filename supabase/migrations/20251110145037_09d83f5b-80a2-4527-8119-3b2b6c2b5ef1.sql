-- Add missing bento layout image columns to app_settings
ALTER TABLE app_settings 
ADD COLUMN IF NOT EXISTS landing_secondary_image_url TEXT,
ADD COLUMN IF NOT EXISTS landing_secondary_image_alt TEXT,
ADD COLUMN IF NOT EXISTS dashboard_hero_image_url TEXT,
ADD COLUMN IF NOT EXISTS dashboard_hero_image_alt TEXT,
ADD COLUMN IF NOT EXISTS dashboard_secondary_image_url TEXT,
ADD COLUMN IF NOT EXISTS dashboard_secondary_image_alt TEXT;

COMMENT ON COLUMN app_settings.landing_secondary_image_url IS 'Secondary image URL for landing page bento tiles';
COMMENT ON COLUMN app_settings.landing_secondary_image_alt IS 'Alt text for landing secondary image';
COMMENT ON COLUMN app_settings.dashboard_hero_image_url IS 'Hero image URL for dashboard page';
COMMENT ON COLUMN app_settings.dashboard_hero_image_alt IS 'Alt text for dashboard hero image';
COMMENT ON COLUMN app_settings.dashboard_secondary_image_url IS 'Secondary image URL for dashboard bento tiles';
COMMENT ON COLUMN app_settings.dashboard_secondary_image_alt IS 'Alt text for dashboard secondary image';