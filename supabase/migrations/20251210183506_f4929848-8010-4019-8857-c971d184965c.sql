-- Create a security definer function to get the current user's email
CREATE OR REPLACE FUNCTION public.get_auth_user_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM auth.users WHERE id = auth.uid()
$$;

-- Drop existing policy
DROP POLICY IF EXISTS "Users can view their email notifications" ON public.email_notifications;

-- Ensure RLS is enabled and forced
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications FORCE ROW LEVEL SECURITY;

-- Users can only view email notifications sent to their email address
CREATE POLICY "Users can view own email notifications"
ON public.email_notifications
FOR SELECT
TO authenticated
USING (
  recipient_email = get_auth_user_email()
  OR has_role(auth.uid(), 'admin')
  OR has_role(auth.uid(), 'superadmin')
);

-- Only service role/system can insert email notifications (no user policy needed)
-- Only admins can delete email notifications if needed
CREATE POLICY "Admins can manage email notifications"
ON public.email_notifications
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'))
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));