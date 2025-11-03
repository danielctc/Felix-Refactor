-- Add missing columns to report table
ALTER TABLE public.report 
ADD COLUMN IF NOT EXISTS stored_path text,
ADD COLUMN IF NOT EXISTS file_status text,
ADD COLUMN IF NOT EXISTS file_sha256 text;

-- Add is_stale column to dashboard table
ALTER TABLE public.dashboard 
ADD COLUMN IF NOT EXISTS is_stale boolean DEFAULT false;

-- Create design_tokens table
CREATE TABLE IF NOT EXISTS public.design_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tokens jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);

-- Enable RLS on design_tokens
ALTER TABLE public.design_tokens ENABLE ROW LEVEL SECURITY;

-- Design tokens policies
DROP POLICY IF EXISTS "Everyone can view design tokens" ON public.design_tokens;
DROP POLICY IF EXISTS "Admins can manage design tokens" ON public.design_tokens;

CREATE POLICY "Everyone can view design tokens" 
ON public.design_tokens 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage design tokens" 
ON public.design_tokens 
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create partner table (single partner details)
CREATE TABLE IF NOT EXISTS public.partner (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  summary text,
  website text,
  status text,
  tier text,
  verified_level text,
  domain text,
  regions text[],
  tech_tags text[],
  logo_url text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);

-- Enable RLS on partner
ALTER TABLE public.partner ENABLE ROW LEVEL SECURITY;

-- Partner policies
DROP POLICY IF EXISTS "Anyone can view active partner entries" ON public.partner;
DROP POLICY IF EXISTS "Admins can manage partner entries" ON public.partner;

CREATE POLICY "Anyone can view active partner entries" 
ON public.partner 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage partner entries" 
ON public.partner 
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create partner_weights table
CREATE TABLE IF NOT EXISTS public.partner_weights (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tag_match_weight numeric DEFAULT 1.0,
  freshness_weight numeric DEFAULT 1.0,
  evidence_weight numeric DEFAULT 1.0,
  engagement_weight numeric DEFAULT 1.0,
  tier_boost_weight numeric DEFAULT 1.0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);

-- Enable RLS on partner_weights
ALTER TABLE public.partner_weights ENABLE ROW LEVEL SECURITY;

-- Partner weights policies
DROP POLICY IF EXISTS "Everyone can view partner weights" ON public.partner_weights;
DROP POLICY IF EXISTS "Admins can manage partner weights" ON public.partner_weights;

CREATE POLICY "Everyone can view partner weights" 
ON public.partner_weights 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage partner weights" 
ON public.partner_weights 
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default partner weights if none exist
INSERT INTO public.partner_weights (tag_match_weight, freshness_weight, evidence_weight, engagement_weight, tier_boost_weight)
SELECT 1.0, 1.0, 1.0, 1.0, 1.0
WHERE NOT EXISTS (SELECT 1 FROM public.partner_weights LIMIT 1);