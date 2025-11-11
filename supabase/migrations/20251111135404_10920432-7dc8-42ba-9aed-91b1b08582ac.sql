-- Add page_route to bento_layout to support multiple page layouts
ALTER TABLE bento_layout 
  ADD COLUMN IF NOT EXISTS page_route TEXT DEFAULT '/home' NOT NULL;

-- Update existing records to use '/home' route
UPDATE bento_layout SET page_route = '/home' WHERE page_route IS NULL;

-- Create unique constraint per page
ALTER TABLE bento_layout 
  DROP CONSTRAINT IF EXISTS bento_layout_component_id_key,
  ADD CONSTRAINT bento_layout_page_component_unique UNIQUE (page_route, component_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_bento_layout_page_route ON bento_layout(page_route);

-- Add comment
COMMENT ON COLUMN bento_layout.page_route IS 'Page route this component belongs to (e.g., /home, /, /reports)';