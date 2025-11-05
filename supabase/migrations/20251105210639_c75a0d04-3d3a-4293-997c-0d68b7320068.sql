-- Add processing status to dashboard table
ALTER TABLE public.dashboard 
ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'completed' CHECK (processing_status IN ('processing', 'completed', 'failed'));

-- Add error message field
ALTER TABLE public.dashboard 
ADD COLUMN IF NOT EXISTS processing_error TEXT;