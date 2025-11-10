-- Add video_url field to featured_content table
ALTER TABLE featured_content
ADD COLUMN IF NOT EXISTS video_url text;

-- Add media_type to track if it's image or video
ALTER TABLE featured_content
ADD COLUMN IF NOT EXISTS media_type text DEFAULT 'image' CHECK (media_type IN ('image', 'video'));