-- Add enriched_data column to report_context_bundle for storing AI-enriched intelligence
ALTER TABLE report_context_bundle
ADD COLUMN IF NOT EXISTS enriched_data jsonb DEFAULT '{}'::jsonb;

-- Add index for enriched_data queries
CREATE INDEX IF NOT EXISTS idx_report_context_enriched 
ON report_context_bundle USING gin(enriched_data);

COMMENT ON COLUMN report_context_bundle.enriched_data IS 'AI-enriched data from Perplexity, Tavily, GitHub, Reddit etc.';