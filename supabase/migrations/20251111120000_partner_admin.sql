-- Create helper function for updated_at timestamps if not exists
CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Partner core data
CREATE TABLE public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  tags text[] NOT NULL DEFAULT '{}',
  sponsored boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  hidden_reason text,
  last_active_at date,
  engagement_score numeric NOT NULL DEFAULT 0,
  manual_veto_required boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_timestamp_partners
BEFORE UPDATE ON public.partners
FOR EACH ROW
EXECUTE FUNCTION public.trigger_set_timestamp();

-- Weight configuration (single row)
CREATE TABLE public.partner_weight_config (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  tag_match_weight numeric NOT NULL DEFAULT 0.5,
  freshness_weight numeric NOT NULL DEFAULT 0.3,
  engagement_weight numeric NOT NULL DEFAULT 0.15,
  sponsored_weight numeric NOT NULL DEFAULT 0.05,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_timestamp_partner_weight_config
BEFORE UPDATE ON public.partner_weight_config
FOR EACH ROW
EXECUTE FUNCTION public.trigger_set_timestamp();

INSERT INTO public.partner_weight_config (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- Manual veto queue
CREATE TYPE public.partner_veto_status AS ENUM ('pending', 'processing', 'completed');

CREATE TABLE public.partner_veto_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  status public.partner_veto_status NOT NULL DEFAULT 'pending',
  enqueued_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

ALTER TABLE public.partner_veto_queue
  ADD CONSTRAINT partner_veto_queue_partner_unique UNIQUE (partner_id);

CREATE OR REPLACE FUNCTION public.partner_veto_queue_set_requeue_timestamps()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    NEW.enqueued_at = now();
    NEW.processed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_requeue_timestamps_partner_veto_queue
BEFORE UPDATE ON public.partner_veto_queue
FOR EACH ROW
EXECUTE FUNCTION public.partner_veto_queue_set_requeue_timestamps();

-- User profiles for interest tags
CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  interest_tags text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_timestamp_user_profiles
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.trigger_set_timestamp();

-- Related partners RPC
CREATE OR REPLACE FUNCTION public.related_partners(
  _user_id uuid,
  _limit integer DEFAULT 5
)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  description text,
  sponsored boolean,
  tags text[],
  score double precision
)
LANGUAGE sql
STABLE
AS $$
  WITH weights AS (
    SELECT
      COALESCE(tag_match_weight, 0.5) AS tag_match_weight,
      COALESCE(freshness_weight, 0.3) AS freshness_weight,
      COALESCE(engagement_weight, 0.15) AS engagement_weight,
      COALESCE(sponsored_weight, 0.05) AS sponsored_weight
    FROM public.partner_weight_config
    LIMIT 1
  ),
  preferences AS (
    SELECT COALESCE(
      (SELECT interest_tags FROM public.user_profiles WHERE user_id = _user_id),
      '{}'::text[]
    ) AS interest_tags
  )
  SELECT
    p.id,
    p.name,
    p.slug,
    p.description,
    p.sponsored,
    p.tags,
    (
      COALESCE((
        SELECT COUNT(*)::numeric
        FROM unnest(COALESCE(p.tags, '{}'::text[])) tag
        WHERE tag = ANY(pref.interest_tags)
      ), 0) * w.tag_match_weight
      + (
        CASE
          WHEN p.last_active_at IS NULL THEN 0
          ELSE GREATEST(0, 1 - ((CURRENT_DATE - p.last_active_at)::numeric / 180))
        END * w.freshness_weight
      )
      + (COALESCE(p.engagement_score, 0) * w.engagement_weight)
      + (CASE WHEN p.sponsored THEN 1 ELSE 0 END * w.sponsored_weight)
    )::double precision AS score
  FROM public.partners p
  CROSS JOIN weights w
  CROSS JOIN preferences pref
  WHERE NOT p.hidden
  ORDER BY score DESC, p.name ASC
  LIMIT COALESCE(_limit, 5);
$$;
