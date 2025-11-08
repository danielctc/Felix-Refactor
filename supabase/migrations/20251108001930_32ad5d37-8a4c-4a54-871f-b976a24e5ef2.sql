-- Add missing columns to report_progress table for better tracking
ALTER TABLE public.report_progress 
ADD COLUMN IF NOT EXISTS current_section text,
ADD COLUMN IF NOT EXISTS charts_generated integer DEFAULT 0;

-- Add comment for documentation
COMMENT ON COLUMN public.report_progress.current_section IS 'The current section being generated';
COMMENT ON COLUMN public.report_progress.charts_generated IS 'Number of charts generated so far';