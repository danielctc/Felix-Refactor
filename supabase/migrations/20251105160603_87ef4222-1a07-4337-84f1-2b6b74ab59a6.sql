-- Add sticky fields to report table
ALTER TABLE public.report 
ADD COLUMN is_sticky boolean DEFAULT false,
ADD COLUMN sticky_order integer DEFAULT NULL;

-- Create index for efficient querying of sticky reports
CREATE INDEX idx_report_sticky_order ON public.report(is_sticky, sticky_order) 
WHERE is_sticky = true;

-- Add comment for documentation
COMMENT ON COLUMN public.report.is_sticky IS 'Whether this report should be pinned at the top of lists';
COMMENT ON COLUMN public.report.sticky_order IS 'Display order for sticky reports (lower numbers appear first)';