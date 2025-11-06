-- Remove legacy Rube enrichment tracking columns
ALTER TABLE report
  DROP COLUMN IF EXISTS rube_insights_count;

ALTER TABLE report_costs
  DROP COLUMN IF EXISTS rube_per_insight_credits;

COMMENT ON COLUMN report.credits_used IS 'Number of credits consumed to generate this report.';
