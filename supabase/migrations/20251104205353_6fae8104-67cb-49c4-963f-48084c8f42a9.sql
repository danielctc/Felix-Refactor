-- Remove the overly permissive "Anyone can view reports" policy
DROP POLICY IF EXISTS "Anyone can view reports" ON public.report;

-- The existing "Users can view non-confidential reports" policy should now be the main policy
-- This already has the correct logic:
-- - Non-confidential reports for active users
-- - Confidential reports only for owners
-- - All reports for superadmins

-- Also ensure the "Block pending users from creating reports" logic doesn't affect SELECT
-- Add a simpler policy for authenticated users to view public reports
CREATE POLICY "Authenticated users can view public reports"
ON public.report
FOR SELECT
TO authenticated
USING (
  is_confidential = false OR 
  user_id = auth.uid() OR 
  has_role(auth.uid(), 'superadmin'::app_role)
);