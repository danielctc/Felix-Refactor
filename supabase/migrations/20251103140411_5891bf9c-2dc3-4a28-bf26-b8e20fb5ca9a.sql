-- Update advertisement_status enum to include 'ended'
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'ended' AND enumtypid = 'public.advertisement_status'::regtype) THEN
    ALTER TYPE public.advertisement_status ADD VALUE 'ended';
  END IF;
END $$;

-- Add engagement_score to partners table
ALTER TABLE public.partners 
ADD COLUMN IF NOT EXISTS engagement_score integer DEFAULT 0;

-- Create profile_status enum if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'profile_status') THEN
    CREATE TYPE public.profile_status AS ENUM ('pending', 'active', 'disabled');
  END IF;
END $$;

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  company_name text,
  job_title text,
  status public.profile_status DEFAULT 'active',
  email_preferences jsonb DEFAULT '{}'::jsonb,
  interest_tags text[],
  search_credits integer DEFAULT 0,
  search_credits_refresh_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id),
  UNIQUE(user_id)
);

-- Enable RLS on user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- User profiles policies (drop first if exists)
DROP POLICY IF EXISTS "Users can view their own user profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update their own user profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can view all user profiles" ON public.user_profiles;

CREATE POLICY "Users can view their own user profile" 
ON public.user_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own user profile" 
ON public.user_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all user profiles" 
ON public.user_profiles 
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));