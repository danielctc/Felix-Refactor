-- Phase 6: Enhanced Wizard Features
-- Add featured wizard functionality and usage tracking

-- Add new columns to custom_wizards table
ALTER TABLE custom_wizards
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured_order INTEGER,
  ADD COLUMN IF NOT EXISTS usage_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS icon_name TEXT DEFAULT 'Wand2',
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create index for featured wizards (only index featured ones for performance)
CREATE INDEX IF NOT EXISTS idx_custom_wizards_featured 
  ON custom_wizards(is_featured, featured_order) 
  WHERE is_featured = true AND is_active = true;

-- Create index for usage tracking (most popular first)
CREATE INDEX IF NOT EXISTS idx_custom_wizards_usage 
  ON custom_wizards(usage_count DESC, last_used_at DESC)
  WHERE is_active = true;

-- Create index for tag-based searching
CREATE INDEX IF NOT EXISTS idx_custom_wizards_tags 
  ON custom_wizards USING GIN(tags)
  WHERE is_active = true;

-- Add comment
COMMENT ON COLUMN custom_wizards.is_featured IS 'Whether this wizard should be featured on the dashboard';
COMMENT ON COLUMN custom_wizards.featured_order IS 'Display order for featured wizards (lower = higher priority)';
COMMENT ON COLUMN custom_wizards.usage_count IS 'Number of times this wizard has been used to create reports';
COMMENT ON COLUMN custom_wizards.last_used_at IS 'Timestamp of when this wizard was last used';
COMMENT ON COLUMN custom_wizards.icon_name IS 'Lucide icon name for display';
COMMENT ON COLUMN custom_wizards.tags IS 'Array of tags for categorization and search';