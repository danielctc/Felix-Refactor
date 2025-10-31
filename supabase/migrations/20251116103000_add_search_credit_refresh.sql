-- Track the next scheduled refresh for search credits and expose a helper to reset credits
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS search_credits_refresh_at timestamptz NOT NULL DEFAULT (now() + INTERVAL '30 days');

UPDATE public.user_profiles
SET search_credits_refresh_at = now() + INTERVAL '30 days'
WHERE search_credits_refresh_at IS NULL;

CREATE OR REPLACE FUNCTION public.refresh_user_search_credits(
  p_user_id uuid,
  p_default integer DEFAULT 100
)
RETURNS public.user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile public.user_profiles;
  target_default integer := GREATEST(p_default, 0);
BEGIN
  IF auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'refresh_user_search_credits: caller must match target user (got % expected %)', auth.uid(), p_user_id;
  END IF;

  INSERT INTO public.user_profiles (user_id, interest_tags, search_credits, search_credits_refresh_at)
  VALUES (p_user_id, '{}'::text[], target_default, timezone('utc', now()) + INTERVAL '30 days')
  ON CONFLICT (user_id) DO NOTHING;

  SELECT *
  INTO profile
  FROM public.user_profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to load user profile for %', p_user_id;
  END IF;

  IF profile.search_credits_refresh_at <= timezone('utc', now()) THEN
    UPDATE public.user_profiles
    SET search_credits = target_default,
        search_credits_refresh_at = timezone('utc', now()) + INTERVAL '30 days',
        updated_at = timezone('utc', now())
    WHERE user_id = p_user_id
    RETURNING * INTO profile;
  END IF;

  RETURN profile;
END;
$$;

GRANT EXECUTE ON FUNCTION public.refresh_user_search_credits(uuid, integer) TO authenticated;
