-- Update RLS policy to allow both admin and superadmin to view all user profiles
DROP POLICY IF EXISTS "Admins can view all user profiles" ON public.user_profiles;

CREATE POLICY "Admins can view all user profiles" 
ON public.user_profiles 
FOR ALL 
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Also update the profiles table policy if it exists
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Update user tokens policy for admins
DROP POLICY IF EXISTS "Admins can view all user tokens" ON public.user_tokens;

CREATE POLICY "Admins can view all user tokens" 
ON public.user_tokens 
FOR SELECT 
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
);