-- Create report_context_bundle table for reusable evidence bundles
CREATE TABLE public.report_context_bundle (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  source_url TEXT,
  excerpt TEXT,
  tags TEXT[],
  captured_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb,
  tenant_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.report_context_bundle ENABLE ROW LEVEL SECURITY;

-- Anyone can view context bundles
CREATE POLICY "Anyone can view context bundles"
ON public.report_context_bundle
FOR SELECT
USING (true);

-- Authenticated users can create context bundles
CREATE POLICY "Authenticated users can create context bundles"
ON public.report_context_bundle
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Users can update context bundles (no ownership check for now)
CREATE POLICY "Authenticated users can update context bundles"
ON public.report_context_bundle
FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Users can delete context bundles (no ownership check for now)
CREATE POLICY "Authenticated users can delete context bundles"
ON public.report_context_bundle
FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Add updated_at trigger
CREATE TRIGGER update_report_context_bundle_updated_at
BEFORE UPDATE ON public.report_context_bundle
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();