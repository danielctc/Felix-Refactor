-- Add a default member role for standard users and ensure search credits tracking
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'member';

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS search_credits integer NOT NULL DEFAULT 100;

ALTER TABLE public.user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_search_credits_nonnegative;

ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_search_credits_nonnegative
  CHECK (search_credits >= 0);
