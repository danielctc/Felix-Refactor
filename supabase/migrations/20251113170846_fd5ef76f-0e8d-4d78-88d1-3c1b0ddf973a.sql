-- Phase 1: Fix Report Privacy Model
-- Add new privacy columns
ALTER TABLE report ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE;
ALTER TABLE report ADD COLUMN IF NOT EXISTS shared_at TIMESTAMPTZ;

-- Create index for faster public report queries
CREATE INDEX IF NOT EXISTS idx_report_is_public ON report(is_public) WHERE is_public = true;

-- Drop all existing SELECT policies on report table
DROP POLICY IF EXISTS "Admins can view all reports" ON report;
DROP POLICY IF EXISTS "Users can view published reports" ON report;
DROP POLICY IF EXISTS "Users can view reports" ON report;
DROP POLICY IF EXISTS "Users can view their own reports" ON report;

-- Drop existing UPDATE policies to recreate them
DROP POLICY IF EXISTS "Admins can update any report" ON report;
DROP POLICY IF EXISTS "Users can update their own reports" ON report;

-- Create new privacy-first SELECT policies
CREATE POLICY "Users can view their own reports"
ON report FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can view public reports"
ON report FOR SELECT
TO authenticated
USING (is_public = true);

CREATE POLICY "Admins can view all reports"
ON report FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Recreate UPDATE policies
CREATE POLICY "Users can update their own reports"
ON report FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can update any report"
ON report FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Set all existing reports to private by default
UPDATE report SET is_public = false WHERE is_public IS NULL;