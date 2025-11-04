-- Drop the conflicting policies
DROP POLICY IF EXISTS "Authenticated users can view public reports" ON public.report;
DROP POLICY IF EXISTS "Users can view non-confidential reports" ON public.report;

-- Create a single, simplified policy for viewing reports
CREATE POLICY "Users can view reports"
ON public.report
FOR SELECT
TO authenticated
USING (
  -- User can see all non-confidential reports
  (is_confidential = false)
  OR 
  -- User can see their own confidential reports
  (is_confidential = true AND user_id = auth.uid())
  OR
  -- Superadmins can see all reports
  has_role(auth.uid(), 'superadmin'::app_role)
);