-- Add analytics columns to featured_content table
ALTER TABLE featured_content
ADD COLUMN IF NOT EXISTS views integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS clicks integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_viewed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS last_clicked_at timestamp with time zone;

-- Create function to increment featured content views
CREATE OR REPLACE FUNCTION increment_featured_content_views(content_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE featured_content
  SET 
    views = views + 1,
    last_viewed_at = now()
  WHERE id = content_id;
END;
$$;

-- Create function to increment featured content clicks
CREATE OR REPLACE FUNCTION increment_featured_content_clicks(content_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE featured_content
  SET 
    clicks = clicks + 1,
    last_clicked_at = now()
  WHERE id = content_id;
END;
$$;