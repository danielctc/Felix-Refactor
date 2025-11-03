-- Update dashboard RLS policy to allow all active users to view dashboards
DROP POLICY IF EXISTS "Users can view their own dashboards" ON public.dashboard;

CREATE POLICY "Active users can view dashboards"
ON public.dashboard
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid() 
    AND user_profiles.status = 'active'::profile_status
  )
  OR has_role(auth.uid(), 'superadmin'::app_role)
);