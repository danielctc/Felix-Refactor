-- Create performance_logs table for tracking edge function performance
CREATE TABLE IF NOT EXISTS public.performance_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  function_name TEXT NOT NULL,
  request_id TEXT NOT NULL,
  user_id UUID,
  total_duration_ms INTEGER NOT NULL,
  stages JSONB NOT NULL DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_performance_logs_created_at ON public.performance_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_performance_logs_function_name ON public.performance_logs(function_name);
CREATE INDEX IF NOT EXISTS idx_performance_logs_request_id ON public.performance_logs(request_id);

-- Enable RLS
ALTER TABLE public.performance_logs ENABLE ROW LEVEL SECURITY;

-- Admins can view all performance logs
CREATE POLICY "Admins can view all performance logs"
ON public.performance_logs
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'superadmin'::app_role)
);

-- Service role can insert performance logs
CREATE POLICY "Service role can insert performance logs"
ON public.performance_logs
FOR INSERT
TO authenticated
WITH CHECK (true);