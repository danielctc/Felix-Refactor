-- Add source tracking for imported vs generated reports
ALTER TABLE research_reports 
ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'parallel' 
CHECK (source IN ('parallel', 'imported'));

-- Add column for storing original imported markdown
ALTER TABLE research_reports 
ADD COLUMN IF NOT EXISTS imported_markdown TEXT;

-- Add public visibility flag
ALTER TABLE research_reports 
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN research_reports.source IS 'Source of the report: parallel (API generated) or imported (manually uploaded)';
COMMENT ON COLUMN research_reports.is_public IS 'Whether this report is publicly visible to non-premium users';

-- Update RLS: Allow anyone to view public reports (bypasses premium requirement)
CREATE POLICY "Anyone can view public reports"
ON research_reports
FOR SELECT
TO authenticated
USING (is_public = true);

-- Admin policy for managing all reports
CREATE POLICY "Admins can manage all reports"
ON research_reports
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin', 'superadmin')
  )
);