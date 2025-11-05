-- Add detail level support to control_frame_templates
ALTER TABLE control_frame_templates
ADD COLUMN IF NOT EXISTS detail_level TEXT CHECK (detail_level IN ('brief', 'balanced', 'comprehensive')),
ADD COLUMN IF NOT EXISTS enable_rube_fallback BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS rube_required BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS max_rube_insights INTEGER DEFAULT 10;

CREATE INDEX IF NOT EXISTS idx_control_frame_detail_level 
ON control_frame_templates(detail_level, is_active) 
WHERE is_active = true;

COMMENT ON COLUMN control_frame_templates.detail_level IS 'Report detail level: brief, balanced, or comprehensive';

-- Create report_costs table for credit configuration
CREATE TABLE IF NOT EXISTS report_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL,
  detail_level TEXT NOT NULL CHECK (detail_level IN ('brief', 'balanced', 'comprehensive')),
  base_credits INTEGER NOT NULL DEFAULT 1,
  rube_per_insight_credits NUMERIC(5,2) DEFAULT 0.1,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(report_type, detail_level)
);

-- Enable RLS on report_costs
ALTER TABLE report_costs ENABLE ROW LEVEL SECURITY;

-- Policies for report_costs
CREATE POLICY "Admins can manage report costs"
ON report_costs FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view report costs"
ON report_costs FOR SELECT TO authenticated
USING (true);

-- Insert default costs for each detail level
INSERT INTO report_costs (report_type, detail_level, base_credits, enabled)
SELECT 
  rt.name,
  dl.level,
  CASE 
    WHEN dl.level = 'brief' THEN 1
    WHEN dl.level = 'balanced' THEN 2
    WHEN dl.level = 'comprehensive' THEN 5
  END as base_credits,
  true as enabled
FROM report_types rt
CROSS JOIN (VALUES ('brief'), ('balanced'), ('comprehensive')) AS dl(level)
WHERE rt.is_active = true
ON CONFLICT (report_type, detail_level) DO NOTHING;

-- Add tracking fields to report table
ALTER TABLE report
ADD COLUMN IF NOT EXISTS detail_level TEXT,
ADD COLUMN IF NOT EXISTS rube_insights_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS credits_used INTEGER,
ADD COLUMN IF NOT EXISTS control_frame_version TEXT;

CREATE INDEX IF NOT EXISTS idx_report_detail_level ON report(detail_level);

-- Trigger for updated_at on report_costs
CREATE TRIGGER update_report_costs_updated_at
BEFORE UPDATE ON report_costs
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();