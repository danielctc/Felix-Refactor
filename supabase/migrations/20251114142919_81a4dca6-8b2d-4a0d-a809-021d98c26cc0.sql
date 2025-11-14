-- Create report_type_configs table for AI model routing
CREATE TABLE IF NOT EXISTS report_type_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL UNIQUE,
  ai_strategy TEXT NOT NULL CHECK (ai_strategy IN ('hybrid', 'gpt5_only', 'claude_only')),
  content_model TEXT,
  chart_model TEXT,
  description TEXT,
  use_cases TEXT[],
  settings JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default configurations
INSERT INTO report_type_configs (report_type, ai_strategy, content_model, chart_model, description, use_cases) VALUES
('technology', 'gpt5_only', 'openai/gpt-5', 'openai/gpt-5', 'Structured technical reports with detailed specifications', ARRAY['technical', 'documentation', 'architecture']),
('vendor', 'hybrid', 'openai/gpt-5', 'google/gemini-2.5-flash', 'Comprehensive vendor analysis with visual charts', ARRAY['analysis', 'comparison', 'evaluation']),
('practice', 'claude_only', 'claude-sonnet-4-5', 'claude-sonnet-4-5', 'Beginner-friendly guides with visual aids', ARRAY['tutorial', 'guide', 'introduction']),
('comparison', 'hybrid', 'openai/gpt-5', 'google/gemini-2.5-flash', 'Side-by-side comparisons with data visualizations', ARRAY['comparison', 'evaluation', 'decision'])
ON CONFLICT (report_type) DO NOTHING;

-- Enable RLS
ALTER TABLE report_type_configs ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view configs" ON report_type_configs FOR SELECT USING (true);

CREATE POLICY "Admins can manage configs" ON report_type_configs FOR ALL USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Add trigger for updated_at
CREATE TRIGGER update_report_type_configs_updated_at
  BEFORE UPDATE ON report_type_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments
COMMENT ON TABLE report_type_configs IS 'Configuration for AI model routing by report type';
COMMENT ON COLUMN report_type_configs.ai_strategy IS 'Strategy: hybrid (GPT-5 + Claude), gpt5_only (fast, technical), or claude_only (visual, beginner-friendly)';
COMMENT ON COLUMN report_type_configs.content_model IS 'AI model for content generation';
COMMENT ON COLUMN report_type_configs.chart_model IS 'AI model for chart generation';