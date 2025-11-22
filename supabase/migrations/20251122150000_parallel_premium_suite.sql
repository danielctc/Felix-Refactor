-- Parallel premium suite schema additions
-- Ensure user_type column and constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'user_type'
  ) THEN
    ALTER TABLE users
    ADD COLUMN user_type text NOT NULL DEFAULT 'end_user';
  END IF;
END $$;

ALTER TABLE users DROP CONSTRAINT IF EXISTS user_type_check;
ALTER TABLE users
ADD CONSTRAINT user_type_check
CHECK (user_type IN (
  'superadmin',
  'admin',
  'channel_partner',
  'vendor',
  'distributor',
  'end_user'
));

-- Premium flag per user
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_premium boolean NOT NULL DEFAULT false;

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_key text UNIQUE NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Seed products
INSERT INTO products (product_key, label)
VALUES
  ('deep_research', 'Deep research report (Ultra)'),
  ('prospect_dataset_enriched', 'Prospect dataset plus enrichment'),
  ('lead_enrichment', 'Lead list enrichment'),
  ('topic_monitor', 'Topic monitor')
ON CONFLICT (product_key) DO NOTHING;

-- Product access roles
CREATE TABLE IF NOT EXISTS product_access_roles (
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_type text NOT NULL,
  premium_only boolean NOT NULL DEFAULT true,
  PRIMARY KEY (product_id, user_type)
);

-- Seed access roles for end_user and channel_partner
INSERT INTO product_access_roles (product_id, user_type, premium_only)
SELECT id, 'end_user', true FROM products
ON CONFLICT DO NOTHING;

INSERT INTO product_access_roles (product_id, user_type, premium_only)
SELECT id, 'channel_partner', true FROM products
ON CONFLICT DO NOTHING;

-- Research reports
CREATE TABLE IF NOT EXISTS research_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL,
  question text NOT NULL,
  status text NOT NULL CHECK (status IN ('queued', 'running', 'complete', 'failed')),
  processor text NOT NULL DEFAULT 'ultra',
  result_markdown text,
  summary_text text,
  chart_data jsonb,
  raw_response jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Prospect lists
CREATE TABLE IF NOT EXISTS prospect_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  query_text text NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('findall', 'upload')),
  status text NOT NULL CHECK (status IN ('queued', 'running', 'complete', 'failed')),
  match_limit integer NOT NULL DEFAULT 50,
  result_count integer,
  raw_request jsonb,
  raw_response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prospect_list_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_list_id uuid NOT NULL REFERENCES prospect_lists(id) ON DELETE CASCADE,
  company_name text,
  website text,
  description text,
  location text,
  sector text,
  funding_round text,
  funding_amount numeric,
  extra_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Topic monitors
CREATE TABLE IF NOT EXISTS topic_monitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  query text NOT NULL,
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly')),
  status text NOT NULL CHECK (status IN ('active', 'paused', 'error')),
  monitor_run_id text,
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS topic_monitor_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_monitor_id uuid NOT NULL REFERENCES topic_monitors(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text,
  snippet text,
  event_date timestamptz,
  raw_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
