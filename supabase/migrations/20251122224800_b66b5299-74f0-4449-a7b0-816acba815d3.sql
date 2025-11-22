-- Create prospect_lists table
CREATE TABLE public.prospect_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  query_text TEXT NOT NULL,
  category TEXT,
  source_type TEXT NOT NULL DEFAULT 'query' CHECK (source_type IN ('query', 'findall', 'template', 'csv')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  match_limit INTEGER DEFAULT 50,
  run_id TEXT,
  result_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.prospect_lists ENABLE ROW LEVEL SECURITY;

-- RLS Policies for prospect_lists
CREATE POLICY "Users can view their own prospect lists"
  ON public.prospect_lists
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own prospect lists"
  ON public.prospect_lists
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own prospect lists"
  ON public.prospect_lists
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Admins can view all lists
CREATE POLICY "Admins can view all prospect lists"
  ON public.prospect_lists
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Create indexes for prospect_lists
CREATE INDEX idx_prospect_lists_user_id ON public.prospect_lists(user_id);
CREATE INDEX idx_prospect_lists_status ON public.prospect_lists(status);
CREATE INDEX idx_prospect_lists_run_id ON public.prospect_lists(run_id) WHERE run_id IS NOT NULL;

-- Create prospect_results table
CREATE TABLE public.prospect_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id UUID NOT NULL REFERENCES public.prospect_lists(id) ON DELETE CASCADE,
  row_number INTEGER,
  name TEXT,
  company_name TEXT,
  website TEXT,
  description TEXT,
  location TEXT,
  sector TEXT,
  funding_round TEXT,
  funding_amount NUMERIC,
  enriched_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.prospect_results ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view results from their own lists
CREATE POLICY "Users can view their own prospect results"
  ON public.prospect_results
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.prospect_lists
      WHERE prospect_lists.id = prospect_results.list_id
      AND prospect_lists.user_id = auth.uid()
    )
  );

-- Admins can view all results
CREATE POLICY "Admins can view all prospect results"
  ON public.prospect_results
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Create indexes for prospect_results
CREATE INDEX idx_prospect_results_list_id ON public.prospect_results(list_id);

-- Create trigger for updating updated_at
CREATE TRIGGER update_prospect_lists_updated_at
  BEFORE UPDATE ON public.prospect_lists
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();