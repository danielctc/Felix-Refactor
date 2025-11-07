-- Phase 1.1: Add tool execution tracking to reports table
ALTER TABLE report 
ADD COLUMN IF NOT EXISTS tool_execution_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS tool_results_summary JSONB DEFAULT '{}'::jsonb;

-- Create index for analytics queries
CREATE INDEX IF NOT EXISTS idx_c1_tool_executions_report_slug 
ON c1_tool_executions(report_slug) 
WHERE report_slug IS NOT NULL;

-- Add report_slug column to tool executions if it doesn't exist
ALTER TABLE c1_tool_executions 
ADD COLUMN IF NOT EXISTS report_slug TEXT;

-- Phase 2.2: Create report progress tracking table for real-time updates
CREATE TABLE IF NOT EXISTS report_progress (
  slug TEXT PRIMARY KEY,
  stage TEXT NOT NULL CHECK (stage IN ('initializing', 'research', 'generation', 'validation', 'complete')),
  progress INTEGER NOT NULL CHECK (progress >= 0 AND progress <= 100),
  current_section TEXT,
  sections_complete INTEGER DEFAULT 0,
  sections_total INTEGER DEFAULT 0,
  charts_generated INTEGER DEFAULT 0,
  charts_target INTEGER DEFAULT 0,
  estimated_time_remaining INTEGER DEFAULT 0,
  tool_calls_completed INTEGER DEFAULT 0,
  tool_calls_total INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on report_progress
ALTER TABLE report_progress ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read progress
CREATE POLICY "Anyone can view report progress"
  ON report_progress FOR SELECT
  TO authenticated
  USING (true);

-- Only service role can update progress
CREATE POLICY "Service role can update progress"
  ON report_progress FOR ALL
  TO service_role
  USING (true);

-- Enable realtime for progress updates
ALTER PUBLICATION supabase_realtime ADD TABLE report_progress;

-- Phase 3.2: Create social intelligence tables
CREATE TABLE IF NOT EXISTS social_sentiment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('reddit', 'hn', 'twitter', 'github')),
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  upvotes INTEGER,
  comment_count INTEGER,
  post_url TEXT,
  excerpt TEXT,
  author TEXT,
  posted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('github', 'stackoverflow', 'npm')),
  stars INTEGER,
  forks INTEGER,
  open_issues INTEGER,
  contributors INTEGER,
  downloads INTEGER,
  questions INTEGER,
  avg_answer_time INTEGER,
  last_commit_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on social tables
ALTER TABLE social_sentiment ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_activity ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read social data
CREATE POLICY "Anyone can view social sentiment"
  ON social_sentiment FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can view community activity"
  ON community_activity FOR SELECT
  TO authenticated
  USING (true);

-- Service role can manage social data
CREATE POLICY "Service role manages social sentiment"
  ON social_sentiment FOR ALL
  TO service_role
  USING (true);

CREATE POLICY "Service role manages community activity"
  ON community_activity FOR ALL
  TO service_role
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_social_sentiment_subject ON social_sentiment(subject);
CREATE INDEX IF NOT EXISTS idx_social_sentiment_created_at ON social_sentiment(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_activity_subject ON community_activity(subject);
CREATE INDEX IF NOT EXISTS idx_community_activity_platform ON community_activity(platform);

-- Phase 5.1: Create report quality scoring table
CREATE TABLE IF NOT EXISTS report_quality_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_slug TEXT NOT NULL,
  overall_score DECIMAL(5,2) CHECK (overall_score >= 0 AND overall_score <= 100),
  chart_count INTEGER,
  word_count INTEGER,
  section_completeness DECIMAL(3,2) CHECK (section_completeness >= 0 AND section_completeness <= 1),
  data_freshness_hours INTEGER,
  citation_count INTEGER,
  tool_calls_used INTEGER,
  user_rating DECIMAL(3,2) CHECK (user_rating >= 1 AND user_rating <= 5),
  bounce_rate DECIMAL(3,2),
  time_on_page INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE report_quality_scores ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read scores
CREATE POLICY "Anyone can view quality scores"
  ON report_quality_scores FOR SELECT
  TO authenticated
  USING (true);

-- Service role manages scores
CREATE POLICY "Service role manages quality scores"
  ON report_quality_scores FOR ALL
  TO service_role
  USING (true);

-- Create index
CREATE INDEX IF NOT EXISTS idx_report_quality_scores_slug ON report_quality_scores(report_slug);
CREATE INDEX IF NOT EXISTS idx_report_quality_scores_overall ON report_quality_scores(overall_score DESC);