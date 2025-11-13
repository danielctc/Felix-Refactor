-- Create report generation queue table
CREATE TABLE report_generation_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  request_body JSONB NOT NULL,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  processing_time_seconds INTEGER
);

-- Create index for efficient queue processing
CREATE INDEX idx_queue_status_priority ON report_generation_queue(status, priority DESC, created_at ASC);
CREATE INDEX idx_queue_user_id ON report_generation_queue(user_id);
CREATE INDEX idx_queue_slug ON report_generation_queue(slug);

-- Enable RLS
ALTER TABLE report_generation_queue ENABLE ROW LEVEL SECURITY;

-- Users can view their own queue entries
CREATE POLICY "Users can view their own queue entries"
ON report_generation_queue
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all queue entries
CREATE POLICY "Admins can view all queue entries"
ON report_generation_queue
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Service role can manage queue
CREATE POLICY "Service role can manage queue"
ON report_generation_queue
FOR ALL
USING (true);

-- Function to calculate user priority based on tokens and role
CREATE OR REPLACE FUNCTION calculate_queue_priority(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_priority INTEGER := 0;
  v_tokens INTEGER;
  v_is_admin BOOLEAN;
BEGIN
  -- Check if user is admin/superadmin
  SELECT EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = p_user_id 
    AND role IN ('admin', 'superadmin')
  ) INTO v_is_admin;
  
  -- Admins get +10 priority
  IF v_is_admin THEN
    v_priority := v_priority + 10;
  END IF;
  
  -- Add token-based priority (tokens/100, capped at 10)
  SELECT COALESCE(tokens_remaining, 0) 
  INTO v_tokens 
  FROM user_tokens 
  WHERE user_id = p_user_id;
  
  v_priority := v_priority + LEAST(FLOOR(v_tokens::NUMERIC / 100), 10);
  
  RETURN v_priority;
END;
$$;

-- Function to get queue statistics
CREATE OR REPLACE FUNCTION get_queue_statistics()
RETURNS TABLE(
  total_queued BIGINT,
  total_processing BIGINT,
  total_completed_today BIGINT,
  total_failed_today BIGINT,
  avg_processing_time_seconds NUMERIC,
  avg_wait_time_seconds NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) FILTER (WHERE status = 'queued')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'processing')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'completed' AND completed_at > NOW() - INTERVAL '24 hours')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'failed' AND completed_at > NOW() - INTERVAL '24 hours')::BIGINT,
    AVG(processing_time_seconds) FILTER (WHERE status = 'completed' AND completed_at > NOW() - INTERVAL '24 hours'),
    AVG(EXTRACT(EPOCH FROM (started_at - created_at))) FILTER (WHERE started_at IS NOT NULL AND created_at > NOW() - INTERVAL '24 hours')
  FROM report_generation_queue;
END;
$$;