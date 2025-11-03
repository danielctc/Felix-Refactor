-- Update handle_new_user_profile to create user_profiles with pending status
DROP FUNCTION IF EXISTS public.handle_new_user_profile() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Create profile entry
  INSERT INTO public.profiles (id, email, first_name, last_name)
  VALUES (
    NEW.id, 
    NEW.email,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name'
  );
  
  -- Create user_profiles entry with pending status
  INSERT INTO public.user_profiles (user_id, email, status)
  VALUES (
    NEW.id,
    NEW.email,
    'pending'::profile_status
  );
  
  RETURN NEW;
END;
$$;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- Add RLS policy to block pending users from accessing protected data
CREATE POLICY "Block pending users from viewing reports"
ON public.report
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.status = 'active'
  )
);

CREATE POLICY "Block pending users from creating reports"
ON public.report
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.status = 'active'
  )
);

CREATE POLICY "Block pending users from viewing partners"
ON public.partners
FOR SELECT
USING (
  is_active = true AND (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE user_profiles.user_id = auth.uid()
      AND user_profiles.status = 'active'
    )
  )
);