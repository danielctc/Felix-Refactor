-- Phase 5: Quality Scoring & A/B Testing (Simplified)
CREATE TABLE IF NOT EXISTS public.report_quality_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_slug TEXT NOT NULL,
  overall_score DECIMAL(3,2) CHECK (overall_score >= 0 AND overall_score <= 1),
  completeness_score DECIMAL(3,2) CHECK (completeness_score >= 0 AND completeness_score <= 1),
  depth_score DECIMAL(3,2) CHECK (depth_score >= 0 AND depth_score <= 1),
  visualization_score DECIMAL(3,2) CHECK (visualization_score >= 0 AND visualization_score <= 1),
  freshness_score DECIMAL(3,2) CHECK (freshness_score >= 0 AND freshness_score <= 1),
  word_count INTEGER,
  chart_count INTEGER,
  section_count INTEGER,
  tool_calls_count INTEGER,
  context_bundle_count INTEGER,
  external_sources_count INTEGER,
  generation_time_seconds INTEGER,
  prompt_version TEXT,
  model_used TEXT,
  experiment_id UUID,
  experiment_variant TEXT CHECK (experiment_variant IN ('control', 'variant', NULL)),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_quality_scores_report_slug ON report_quality_scores(report_slug);
CREATE INDEX idx_quality_scores_overall ON report_quality_scores(overall_score DESC);
CREATE INDEX idx_quality_scores_created ON report_quality_scores(created_at DESC);

ALTER TABLE report_quality_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Quality scores viewable by authenticated" ON report_quality_scores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Quality scores insertable by service role" ON report_quality_scores FOR INSERT TO service_role WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.prompt_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_name TEXT NOT NULL UNIQUE,
  description TEXT,
  control_prompt TEXT NOT NULL,
  variant_prompt TEXT NOT NULL,
  traffic_split DECIMAL(3,2) DEFAULT 0.50 CHECK (traffic_split >= 0 AND traffic_split <= 1),
  status TEXT DEFAULT 'active' CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  control_reports INTEGER DEFAULT 0,
  variant_reports INTEGER DEFAULT 0,
  control_avg_score DECIMAL(3,2),
  variant_avg_score DECIMAL(3,2),
  winner TEXT CHECK (winner IN ('control', 'variant', 'inconclusive', NULL)),
  report_type TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_experiments_status ON prompt_experiments(status);
CREATE INDEX idx_experiments_type ON prompt_experiments(report_type);

ALTER TABLE prompt_experiments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Experiments viewable by authenticated" ON prompt_experiments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Experiments manageable by admins" ON prompt_experiments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin')
);

CREATE TRIGGER update_quality_scores_updated_at BEFORE UPDATE ON report_quality_scores FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_experiments_updated_at BEFORE UPDATE ON prompt_experiments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();