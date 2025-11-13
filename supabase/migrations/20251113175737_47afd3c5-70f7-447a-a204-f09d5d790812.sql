-- Phase 7: A/B Testing Framework

-- Create table for A/B test experiments
CREATE TABLE public.prompt_ab_tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  prompt_a_id UUID NOT NULL REFERENCES public.prompt(id) ON DELETE CASCADE,
  prompt_b_id UUID NOT NULL REFERENCES public.prompt(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'completed', 'cancelled')),
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  target_sample_size INTEGER DEFAULT 100,
  confidence_level NUMERIC DEFAULT 0.95,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT different_prompts CHECK (prompt_a_id != prompt_b_id)
);

-- Create table for A/B test results
CREATE TABLE public.prompt_ab_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.prompt_ab_tests(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES public.report(id) ON DELETE CASCADE,
  variant TEXT NOT NULL CHECK (variant IN ('A', 'B')),
  prompt_id UUID NOT NULL REFERENCES public.prompt(id) ON DELETE CASCADE,
  quality_score NUMERIC,
  user_feedback INTEGER CHECK (user_feedback >= 1 AND user_feedback <= 5),
  completion_time_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.prompt_ab_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_ab_test_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for prompt_ab_tests
CREATE POLICY "Admins can manage A/B tests"
  ON public.prompt_ab_tests
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Users can view running A/B tests"
  ON public.prompt_ab_tests
  FOR SELECT
  USING (status = 'running' OR status = 'completed');

-- RLS Policies for prompt_ab_test_results
CREATE POLICY "Admins can manage A/B test results"
  ON public.prompt_ab_test_results
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Users can view A/B test results"
  ON public.prompt_ab_test_results
  FOR SELECT
  USING (true);

-- Create indexes
CREATE INDEX idx_ab_tests_status ON public.prompt_ab_tests(status);
CREATE INDEX idx_ab_tests_dates ON public.prompt_ab_tests(start_date, end_date);
CREATE INDEX idx_ab_test_results_test_id ON public.prompt_ab_test_results(test_id);
CREATE INDEX idx_ab_test_results_variant ON public.prompt_ab_test_results(variant);

-- Create trigger for updated_at
CREATE TRIGGER update_prompt_ab_tests_updated_at
  BEFORE UPDATE ON public.prompt_ab_tests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate A/B test statistics
CREATE OR REPLACE FUNCTION public.calculate_ab_test_stats(test_id_param UUID)
RETURNS TABLE (
  variant TEXT,
  sample_size BIGINT,
  avg_quality_score NUMERIC,
  avg_completion_time NUMERIC,
  avg_user_feedback NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.variant,
    COUNT(*)::BIGINT as sample_size,
    AVG(r.quality_score) as avg_quality_score,
    AVG(r.completion_time_seconds) as avg_completion_time,
    AVG(r.user_feedback) as avg_user_feedback
  FROM prompt_ab_test_results r
  WHERE r.test_id = test_id_param
  GROUP BY r.variant;
END;
$$;