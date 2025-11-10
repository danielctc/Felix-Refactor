-- Add link_url field to featured_content
ALTER TABLE featured_content
ADD COLUMN IF NOT EXISTS link_url text;