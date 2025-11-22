-- Create research_reports table for deep research
CREATE TABLE IF NOT EXISTS research_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  question TEXT NOT NULL,
  report_category TEXT,
  time_focus TEXT,
  target_audience TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  run_id TEXT UNIQUE,
  processor TEXT DEFAULT 'ultra',
  output_data JSONB DEFAULT '{}'::jsonb,
  error_message TEXT,
  progress_stage TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Create topic_monitors table for continuous monitoring
CREATE TABLE IF NOT EXISTS topic_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  keywords TEXT[],
  domains TEXT[],
  run_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'failed')),
  check_frequency_hours INTEGER DEFAULT 24,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create monitor_updates table for storing changes
CREATE TABLE IF NOT EXISTS monitor_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id UUID REFERENCES topic_monitors(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT,
  source_url TEXT,
  published_at TIMESTAMPTZ,
  relevance_score NUMERIC,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create search_queries table for search history
CREATE TABLE IF NOT EXISTS search_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  category TEXT,
  filters JSONB DEFAULT '{}'::jsonb,
  results_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create search_results table for caching
CREATE TABLE IF NOT EXISTS search_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID REFERENCES search_queries(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  excerpt TEXT,
  url TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  relevance_score NUMERIC,
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_research_reports_user_id ON research_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_research_reports_status ON research_reports(status) WHERE status IN ('queued', 'running');
CREATE INDEX IF NOT EXISTS idx_topic_monitors_user_id ON topic_monitors(user_id);
CREATE INDEX IF NOT EXISTS idx_topic_monitors_status ON topic_monitors(status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_monitor_updates_monitor_id ON monitor_updates(monitor_id);
CREATE INDEX IF NOT EXISTS idx_monitor_updates_is_read ON monitor_updates(is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_search_queries_user_id ON search_queries(user_id);
CREATE INDEX IF NOT EXISTS idx_search_results_query_id ON search_results(query_id);

-- Enable RLS
ALTER TABLE research_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitor_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for research_reports
CREATE POLICY "Users can view their own reports"
  ON research_reports FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own reports"
  ON research_reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reports"
  ON research_reports FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all reports"
  ON research_reports FOR ALL
  USING (true);

-- RLS Policies for topic_monitors
CREATE POLICY "Users can view their own monitors"
  ON topic_monitors FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own monitors"
  ON topic_monitors FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own monitors"
  ON topic_monitors FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own monitors"
  ON topic_monitors FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for monitor_updates
CREATE POLICY "Users can view updates from their monitors"
  ON monitor_updates FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM topic_monitors 
      WHERE topic_monitors.id = monitor_updates.monitor_id 
      AND topic_monitors.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update read status"
  ON monitor_updates FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM topic_monitors 
      WHERE topic_monitors.id = monitor_updates.monitor_id 
      AND topic_monitors.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all updates"
  ON monitor_updates FOR ALL
  USING (true);

-- RLS Policies for search_queries
CREATE POLICY "Users can view their own search history"
  ON search_queries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create searches"
  ON search_queries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for search_results
CREATE POLICY "Users can view results from their searches"
  ON search_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM search_queries 
      WHERE search_queries.id = search_results.query_id 
      AND search_queries.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage search results"
  ON search_results FOR ALL
  USING (true);