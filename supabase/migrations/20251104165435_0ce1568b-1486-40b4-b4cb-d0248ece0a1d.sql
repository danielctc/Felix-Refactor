-- Add featured_type column to dashboard table
ALTER TABLE dashboard
ADD COLUMN featured_type text CHECK (featured_type IN ('analyst_pick', 'community_pick'));

-- Create index for querying featured reports
CREATE INDEX idx_dashboard_featured_type ON dashboard(featured_type) WHERE featured_type IS NOT NULL;