-- Create enum for advertisement status if it does not already exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'advertisement_status'
  ) THEN
    CREATE TYPE public.advertisement_status AS ENUM (
      'draft',
      'scheduled',
      'active',
      'paused',
      'ended'
    );
  END IF;
END $$;

-- Ensure the helper trigger for updated_at columns exists
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Create advertisements table
CREATE TABLE IF NOT EXISTS public.advertisements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  placement text,
  status public.advertisement_status NOT NULL DEFAULT 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  budget numeric,
  spend numeric DEFAULT 0,
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Keep updated_at in sync
DROP TRIGGER IF EXISTS set_advertisements_updated_at ON public.advertisements;
CREATE TRIGGER set_advertisements_updated_at
BEFORE UPDATE ON public.advertisements
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Helpful indexes for querying by status and placement
CREATE INDEX IF NOT EXISTS advertisements_status_idx ON public.advertisements (status);
CREATE INDEX IF NOT EXISTS advertisements_placement_idx ON public.advertisements (placement);
CREATE INDEX IF NOT EXISTS advertisements_starts_at_idx ON public.advertisements (starts_at);

-- Enable row level security
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read advertisement inventory
CREATE POLICY IF NOT EXISTS "Advertisements are viewable by authenticated users"
  ON public.advertisements
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

-- Admins can manage advertisements
CREATE POLICY IF NOT EXISTS "Admins can manage advertisements"
  ON public.advertisements
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
