-- Add report_type and display_type columns to report table
ALTER TABLE public.report 
ADD COLUMN IF NOT EXISTS report_type TEXT,
ADD COLUMN IF NOT EXISTS display_type TEXT;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_report_type ON public.report(report_type);
CREATE INDEX IF NOT EXISTS idx_display_type ON public.report(display_type);

-- Update existing reports to set report_type based on slug prefix
UPDATE public.report
SET report_type = CASE
  WHEN slug LIKE 'comparison-%' THEN 'comparison'
  WHEN slug LIKE 'practice-%' THEN 'practice'
  WHEN slug LIKE 'technology-%' THEN 'technology'
  WHEN slug LIKE 'vendor-%' THEN 'vendor'
  ELSE 'other'
END
WHERE report_type IS NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.report.report_type IS 'Automatically detected report type from slug';
COMMENT ON COLUMN public.report.display_type IS 'Admin override for display type, takes precedence over report_type';