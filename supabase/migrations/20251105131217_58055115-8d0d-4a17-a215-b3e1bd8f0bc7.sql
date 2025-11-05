-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    'active'
  );
  RETURN NEW;
END;
$$;

-- Create trigger to run the function on user signup
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- Backfill existing user profiles with missing data
UPDATE public.user_profiles up
SET 
  email = au.email,
  company_name = au.raw_user_meta_data->>'company_name',
  job_title = au.raw_user_meta_data->>'job_title'
FROM auth.users au
WHERE up.user_id = au.id
  AND (up.email IS NULL OR up.company_name IS NULL OR up.job_title IS NULL);