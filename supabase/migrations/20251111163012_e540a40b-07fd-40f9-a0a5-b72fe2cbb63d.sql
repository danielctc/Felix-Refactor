-- Create technology_adoption_analysis table for caching AI analyses
CREATE TABLE IF NOT EXISTS technology_adoption_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technology TEXT NOT NULL,
  industry TEXT,
  analysis JSONB NOT NULL,
  confidence_score NUMERIC,
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'),
  created_by UUID REFERENCES auth.users(id),
  report_id UUID REFERENCES report(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_technology_adoption ON technology_adoption_analysis(technology, industry);
CREATE INDEX IF NOT EXISTS idx_adoption_expires ON technology_adoption_analysis(expires_at);

-- Enable RLS
ALTER TABLE technology_adoption_analysis ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view analyses"
  ON technology_adoption_analysis FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create analyses"
  ON technology_adoption_analysis FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- Trigger for updated_at
CREATE TRIGGER update_technology_adoption_analysis_updated_at
  BEFORE UPDATE ON technology_adoption_analysis
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
