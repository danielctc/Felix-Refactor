-- Database cleanup for content contamination fix

-- 1. Mark known contaminated reports for regeneration
UPDATE report 
SET needs_regeneration = true
WHERE slug IN (
  'technology-evaluation-1762980836639',
  'accountancy-systems-research-uk-1763050676970'
);

-- 2. Mark all reports with unreplaced chart placeholders for regeneration
UPDATE report
SET needs_regeneration = true
WHERE content::text LIKE '%{{CHART_PLACEHOLDER%';

-- 3. Create index on needs_regeneration for faster queries
CREATE INDEX IF NOT EXISTS idx_report_needs_regeneration 
ON report(needs_regeneration) 
WHERE needs_regeneration = true;

COMMENT ON INDEX idx_report_needs_regeneration IS 'Index for reports flagged for regeneration due to contamination or placeholder issues';