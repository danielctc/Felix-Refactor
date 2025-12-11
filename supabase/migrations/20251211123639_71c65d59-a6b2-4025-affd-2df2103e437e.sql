-- Drop existing policies on email_notifications table
DROP POLICY IF EXISTS "Admins can manage email notifications" ON public.email_notifications;
DROP POLICY IF EXISTS "Users can view own email notifications" ON public.email_notifications;

-- Ensure RLS is enabled and forced
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications FORCE ROW LEVEL SECURITY;

-- Only admins can access email notifications (contains sensitive PII)
CREATE POLICY "Admins can manage email notifications" 
ON public.email_notifications 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'))
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));