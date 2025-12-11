-- Create subscription tier enum
CREATE TYPE public.subscription_tier AS ENUM ('free', 'pro', 'enterprise');

-- Create tier_limits table for configuring credit limits per tier
CREATE TABLE public.tier_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tier subscription_tier UNIQUE NOT NULL,
  monthly_credits integer NOT NULL DEFAULT 10,
  daily_credits integer NOT NULL DEFAULT 5,
  max_reports_per_day integer DEFAULT NULL,
  features jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default tier limits
INSERT INTO tier_limits (tier, monthly_credits, daily_credits, max_reports_per_day, features) VALUES
  ('free', 10, 3, 3, '{"priority_queue": false, "advanced_reports": false}'),
  ('pro', 100, 20, null, '{"priority_queue": true, "advanced_reports": true}'),
  ('enterprise', 1000, 100, null, '{"priority_queue": true, "advanced_reports": true, "custom_branding": true}');

-- Create usage_logs table for tracking all credit usage
CREATE TABLE public.usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  report_id uuid REFERENCES public.report(id) ON DELETE SET NULL,
  report_slug text,
  report_type text,
  credits_used integer NOT NULL DEFAULT 1,
  action text NOT NULL DEFAULT 'report_generation',
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Create index for efficient querying
CREATE INDEX idx_usage_logs_user_id ON public.usage_logs(user_id);
CREATE INDEX idx_usage_logs_created_at ON public.usage_logs(created_at);
CREATE INDEX idx_usage_logs_user_date ON public.usage_logs(user_id, created_at);

-- Add subscription_tier to user_profiles
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS subscription_tier subscription_tier DEFAULT 'free';

-- Create usage_alerts table for configuring alert thresholds
CREATE TABLE public.usage_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type text NOT NULL,
  threshold_percent integer NOT NULL DEFAULT 80,
  notify_user boolean DEFAULT true,
  notify_admin boolean DEFAULT true,
  email_template text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default alert thresholds
INSERT INTO usage_alerts (alert_type, threshold_percent, notify_user, notify_admin) VALUES
  ('quota_warning', 80, true, false),
  ('quota_critical', 95, true, true),
  ('quota_exhausted', 100, true, true),
  ('unusual_activity', 0, false, true);

-- Enable RLS
ALTER TABLE public.tier_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_alerts ENABLE ROW LEVEL SECURITY;

-- RLS policies for tier_limits (admin read/write, public read)
CREATE POLICY "Admins can manage tier limits" ON public.tier_limits
  FOR ALL USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));

CREATE POLICY "Everyone can view tier limits" ON public.tier_limits
  FOR SELECT USING (true);

-- RLS policies for usage_logs (admins see all, users see own)
CREATE POLICY "Admins can view all usage logs" ON public.usage_logs
  FOR SELECT USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));

CREATE POLICY "Users can view own usage logs" ON public.usage_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert usage logs" ON public.usage_logs
  FOR INSERT WITH CHECK (true);

-- RLS policies for usage_alerts (admin only)
CREATE POLICY "Admins can manage usage alerts" ON public.usage_alerts
  FOR ALL USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));