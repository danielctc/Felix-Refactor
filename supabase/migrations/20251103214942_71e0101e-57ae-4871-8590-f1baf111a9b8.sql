-- Update RLS policies to allow superadmins to see all dashboards
DROP POLICY IF EXISTS "Users can view their own dashboards" ON public.dashboard;
CREATE POLICY "Users can view their own dashboards"
ON public.dashboard
FOR SELECT
TO authenticated
USING (
  auth.uid() = owner_id 
  OR tenant_id IN (
    SELECT dashboard.tenant_id
    FROM user_roles
    WHERE user_roles.user_id = auth.uid()
  )
  OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Update RLS policies to allow superadmins to see all reports
DROP POLICY IF EXISTS "Block pending users from viewing reports" ON public.report;
CREATE POLICY "Superadmins and active users can view reports"
ON public.report
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'superadmin'::app_role)
  OR EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid() 
    AND user_profiles.status = 'active'::profile_status
  )
);

-- Allow superadmins to create/update any dashboard
CREATE POLICY "Superadmins can manage all dashboards"
ON public.dashboard
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'superadmin'::app_role));

-- Allow superadmins to manage all reports
CREATE POLICY "Superadmins can manage all reports"
ON public.report
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'superadmin'::app_role));