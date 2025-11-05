-- Phase E: Backfill existing reports with detail_level and credits_used

-- Step 1: Set default detail_level to 'balanced' for all reports that don't have one
UPDATE report
SET detail_level = 'balanced'
WHERE detail_level IS NULL;

-- Step 2: Calculate and set credits_used based on report_costs table
-- For reports with detail_level, look up the base credits
UPDATE report
SET credits_used = (
  SELECT COALESCE(rc.base_credits, 1)
  FROM report_costs rc
  WHERE rc.detail_level = report.detail_level
    AND rc.report_type = 'default'
    AND rc.enabled = true
  LIMIT 1
)
WHERE credits_used IS NULL AND detail_level IS NOT NULL;

-- Step 3: For any remaining reports without credits_used, set default to 1
UPDATE report
SET credits_used = 1
WHERE credits_used IS NULL;

-- Step 4: Add comment explaining the migration
COMMENT ON COLUMN report.detail_level IS 'Report detail level: brief, balanced, or comprehensive. Determines depth of analysis and credit cost.';
COMMENT ON COLUMN report.credits_used IS 'Number of credits consumed to generate this report, based on detail_level and rube_insights_count.';