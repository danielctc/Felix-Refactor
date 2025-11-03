-- Create profiles table for user information
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  first_name text,
  last_name text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create advertisement_status enum
CREATE TYPE public.advertisement_status AS ENUM ('draft', 'scheduled', 'active', 'paused', 'completed');

-- Add missing columns to advertisements table
ALTER TABLE public.advertisements 
ADD COLUMN IF NOT EXISTS name text,
ADD COLUMN IF NOT EXISTS placement text,
ADD COLUMN IF NOT EXISTS status public.advertisement_status DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS starts_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS ends_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS spend numeric DEFAULT 0;

-- Update existing advertisements to have a name based on title
UPDATE public.advertisements SET name = title WHERE name IS NULL;

-- Add missing columns to partners table
ALTER TABLE public.partners 
ADD COLUMN IF NOT EXISTS last_active_at timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS manual_veto_required boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS hidden_reason text,
ADD COLUMN IF NOT EXISTS hidden boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS sponsored boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS tags text[];

-- Create function to handle new user profiles
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name)
  VALUES (
    NEW.id, 
    NEW.email,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name'
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new user profile creation
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();