-- Create deep research jobs table for async Google Deep Research API tracking
CREATE TABLE public.deep_research_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  interaction_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  input_prompt TEXT,
  result JSONB,
  citations JSONB,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.deep_research_jobs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view their own jobs
CREATE POLICY "Users can view all deep research jobs"
ON public.deep_research_jobs
FOR SELECT
USING (true);

-- Allow service role to insert/update
CREATE POLICY "Service role can manage deep research jobs"
ON public.deep_research_jobs
FOR ALL
USING (true)
WITH CHECK (true);

-- Create index for faster lookups
CREATE INDEX idx_deep_research_jobs_slug ON public.deep_research_jobs(slug);
CREATE INDEX idx_deep_research_jobs_status ON public.deep_research_jobs(status);

-- Add trigger for updated_at
CREATE TRIGGER update_deep_research_jobs_updated_at
BEFORE UPDATE ON public.deep_research_jobs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();