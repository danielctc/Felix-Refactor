-- Ensure the user_profiles table exists for storing user preferences
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'user_profiles'
  ) THEN
    CREATE TABLE public.user_profiles (
      user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
      interest_tags text[] NOT NULL DEFAULT '{}',
      search_credits integer NOT NULL DEFAULT 100,
      search_credits_refresh_at timestamptz NOT NULL DEFAULT (now() + INTERVAL '30 days'),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  END IF;
END $$;

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS search_credits integer NOT NULL DEFAULT 100;

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS search_credits_refresh_at timestamptz NOT NULL DEFAULT (now() + INTERVAL '30 days');

ALTER TABLE public.user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_search_credits_nonnegative;

ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_search_credits_nonnegative
  CHECK (search_credits >= 0);

UPDATE public.user_profiles
SET search_credits_refresh_at = now() + INTERVAL '30 days'
WHERE search_credits_refresh_at IS NULL;

-- Ensure trigger function exists for maintaining updated_at timestamps
CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Ensure updated_at stays in sync on updates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'set_timestamp_user_profiles'
  ) THEN
    CREATE TRIGGER set_timestamp_user_profiles
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_set_timestamp();
  END IF;
END $$;

-- Enable row level security (safe to run multiple times)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own profile preferences
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_profiles'
      AND polname = 'Users can view their own profile preferences'
  ) THEN
    CREATE POLICY "Users can view their own profile preferences"
      ON public.user_profiles
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Allow users to insert/update their own profile preferences
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_profiles'
      AND polname = 'Users can manage their own profile preferences'
  ) THEN
    CREATE POLICY "Users can manage their own profile preferences"
      ON public.user_profiles
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
