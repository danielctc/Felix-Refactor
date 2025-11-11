-- Create table for edge function error logging
CREATE TABLE IF NOT EXISTS public.edge_function_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name text NOT NULL,
  error_message text,
  error_stack text,
  request_id text,
  user_id uuid REFERENCES auth.users(id),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_edge_function_errors_created ON public.edge_function_errors(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_edge_function_errors_function ON public.edge_function_errors(function_name);
CREATE INDEX IF NOT EXISTS idx_edge_function_errors_user ON public.edge_function_errors(user_id);

-- Enable RLS
ALTER TABLE public.edge_function_errors ENABLE ROW LEVEL SECURITY;

-- Admin can view all errors
CREATE POLICY "Admins can view all edge function errors"
ON public.edge_function_errors
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Service role can insert errors
CREATE POLICY "Service role can insert edge function errors"
ON public.edge_function_errors
FOR INSERT
WITH CHECK (true);