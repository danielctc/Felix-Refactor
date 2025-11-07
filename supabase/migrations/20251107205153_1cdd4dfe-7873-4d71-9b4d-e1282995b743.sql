-- Create c1_tools table for managing external tool integrations
CREATE TABLE IF NOT EXISTS c1_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('web_search', 'web_scrape', 'research', 'ai_generation')),
  
  -- Provider configuration
  provider TEXT NOT NULL CHECK (provider IN ('firecrawl', 'tavily', 'perplexity', 'openai')),
  endpoint_url TEXT,
  requires_api_key BOOLEAN DEFAULT true,
  api_key_env_var TEXT,
  
  -- Tool definition
  parameters JSONB NOT NULL,
  output_schema JSONB,
  
  -- C1 integration
  c1_enabled BOOLEAN DEFAULT true,
  c1_system_prompt_hint TEXT,
  
  -- Status and testing
  is_active BOOLEAN DEFAULT false,
  test_passed BOOLEAN DEFAULT false,
  last_test_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create tool execution log table
CREATE TABLE IF NOT EXISTS c1_tool_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id UUID REFERENCES c1_tools(id) ON DELETE CASCADE,
  input_params JSONB,
  output_result JSONB,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  duration_ms INTEGER,
  executed_at TIMESTAMPTZ DEFAULT now(),
  user_id UUID,
  report_slug TEXT
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_c1_tools_active ON c1_tools(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_c1_tools_provider ON c1_tools(provider);
CREATE INDEX IF NOT EXISTS idx_c1_tool_executions_tool_id ON c1_tool_executions(tool_id);
CREATE INDEX IF NOT EXISTS idx_c1_tool_executions_executed_at ON c1_tool_executions(executed_at DESC);

-- Add update trigger
CREATE TRIGGER update_c1_tools_updated_at
  BEFORE UPDATE ON c1_tools
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE c1_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE c1_tool_executions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for c1_tools
CREATE POLICY "Admins can manage c1_tools"
  ON c1_tools
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view active c1_tools"
  ON c1_tools
  FOR SELECT
  USING (is_active = true);

-- RLS Policies for c1_tool_executions
CREATE POLICY "Admins can view all c1_tool_executions"
  ON c1_tool_executions
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role can insert c1_tool_executions"
  ON c1_tool_executions
  FOR INSERT
  WITH CHECK (true);