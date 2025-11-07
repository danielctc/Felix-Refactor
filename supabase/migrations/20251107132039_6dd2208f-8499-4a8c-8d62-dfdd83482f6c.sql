-- Update the handle_new_user_profile trigger to set status as 'pending' by default
-- This ensures all new users require admin approval before accessing the app

CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.user_profiles (
    user_id,
    email,
    company_name,
    job_title,
    status
  )
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'company_name',
    NEW.raw_user_meta_data->>'job_title',
    'pending'  -- Changed from 'active' to 'pending' to require admin approval
  );
  RETURN NEW;
END;
$function$;