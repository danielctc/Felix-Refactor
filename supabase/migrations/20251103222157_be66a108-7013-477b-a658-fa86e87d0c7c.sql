-- Add confidential flag to report and dashboard tables
ALTER TABLE public.report ADD COLUMN IF NOT EXISTS is_confidential boolean DEFAULT false;
ALTER TABLE public.dashboard ADD COLUMN IF NOT EXISTS is_confidential boolean DEFAULT false;

-- Update dashboard RLS policy to allow viewing non-confidential reports
DROP POLICY IF EXISTS "Active users can view dashboards" ON public.dashboard;

CREATE POLICY "Users can view non-confidential dashboards"
ON public.dashboard
FOR SELECT
TO authenticated
USING (
  (is_confidential = false AND EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid() 
    AND user_profiles.status = 'active'::profile_status
  ))
  OR (is_confidential = true AND owner_id = auth.uid())
  OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Update report RLS policy to allow viewing non-confidential reports
DROP POLICY IF EXISTS "Superadmins and active users can view reports" ON public.report;

CREATE POLICY "Users can view non-confidential reports"
ON public.report
FOR SELECT
TO authenticated
USING (
  (is_confidential = false AND EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid() 
    AND user_profiles.status = 'active'::profile_status
  ))
  OR (is_confidential = true AND user_id = auth.uid())
  OR has_role(auth.uid(), 'superadmin'::app_role)
);