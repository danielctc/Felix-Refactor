-- Add featured_type column to report table
ALTER TABLE report ADD COLUMN IF NOT EXISTS featured_type text CHECK (featured_type IN ('analyst_pick', 'community_pick'));

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_report_featured_type ON report(featured_type) WHERE featured_type IS NOT NULL;