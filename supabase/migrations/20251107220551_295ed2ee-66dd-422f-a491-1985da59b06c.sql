-- Drop and recreate report_quality_scores with correct schema
DROP TABLE IF EXISTS public.report_quality_scores CASCADE;

CREATE TABLE public.report_quality_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_slug TEXT NOT NULL,
  overall_score DECIMAL(5,2) CHECK (overall_score >= 0 AND overall_score <= 100),
  completeness_score DECIMAL(5,2) CHECK (completeness_score >= 0 AND completeness_score <= 100),
  depth_score DECIMAL(5,2) CHECK (depth_score >= 0 AND depth_score <= 100),
  visualization_score DECIMAL(5,2) CHECK (visualization_score >= 0 AND visualization_score <= 100),
  freshness_score DECIMAL(5,2) CHECK (freshness_score >= 0 AND freshness_score <= 100),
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

CREATE TRIGGER update_quality_scores_updated_at BEFORE UPDATE ON report_quality_scores FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE report_quality_scores IS 'Automated quality scoring for generated reports - Phase 5';