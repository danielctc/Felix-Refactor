-- Add additional artwork slots for marketing and dashboard tiles
alter table app_settings
  add column if not exists landing_secondary_image_url text,
  add column if not exists landing_secondary_image_alt text,
  add column if not exists dashboard_hero_image_url text,
  add column if not exists dashboard_hero_image_alt text,
  add column if not exists dashboard_secondary_image_url text,
  add column if not exists dashboard_secondary_image_alt text;
