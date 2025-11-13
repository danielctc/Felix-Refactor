-- Add safeguards for report generation reliability

-- Add started_at to report_progress for timeout detection
ALTER TABLE report_progress 
ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NOW();

-- Add retry tracking and chart status to report table
ALTER TABLE report 
ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS has_charts BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS chart_generation_failed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_retry_at TIMESTAMPTZ;

-- Create index for finding stuck reports efficiently
CREATE INDEX IF NOT EXISTS idx_report_progress_stuck 
ON report_progress(updated_at, stage) 
WHERE stage != 'complete';

-- Create index for retry tracking
CREATE INDEX IF NOT EXISTS idx_report_retry_count 
ON report(retry_count, status) 
WHERE status = 'failed';