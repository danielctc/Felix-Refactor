-- Add status column to report table for draft/published states
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
    CREATE TYPE report_status AS ENUM ('draft', 'published', 'archived');
  END IF;
END $$;

ALTER TABLE report 
ADD COLUMN IF NOT EXISTS status report_status DEFAULT 'published';

-- Create index for filtering by status
CREATE INDEX IF NOT EXISTS idx_report_status ON report(status);

-- Update RLS policies to hide draft reports from non-owners
DROP POLICY IF EXISTS "Users can view their own reports" ON report;
DROP POLICY IF EXISTS "Users can view published reports" ON report;

-- Policy: Users can view their own reports regardless of status
CREATE POLICY "Users can view their own reports"
ON report
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can view published reports from others
CREATE POLICY "Users can view published reports"
ON report
FOR SELECT
TO authenticated
USING (status = 'published' AND (tenant_id IS NULL OR tenant_id = auth.uid()));

-- Policy: Admins can view all reports
CREATE POLICY "Admins can view all reports"
ON report
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Policy: Users can update their own reports
DROP POLICY IF EXISTS "Users can update their own reports" ON report;
CREATE POLICY "Users can update their own reports"
ON report
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy: Admins can update any report
CREATE POLICY "Admins can update any report"
ON report
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));