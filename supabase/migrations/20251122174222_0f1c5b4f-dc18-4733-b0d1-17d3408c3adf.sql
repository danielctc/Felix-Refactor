-- Create lead_enrichment_jobs table
CREATE TABLE IF NOT EXISTS lead_enrichment_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'complete', 'failed')),
  run_id TEXT,
  uploaded_file_name TEXT,
  uploaded_row_count INTEGER DEFAULT 0,
  enriched_row_count INTEGER DEFAULT 0,
  failed_row_count INTEGER DEFAULT 0,
  mapping_config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  last_polled_at TIMESTAMPTZ
);

-- Create lead_enrichment_rows table
CREATE TABLE IF NOT EXISTS lead_enrichment_rows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES lead_enrichment_jobs(id) ON DELETE CASCADE NOT NULL,
  row_number INTEGER NOT NULL,
  original_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- Enriched fields
  company_name TEXT,
  website TEXT,
  industry TEXT,
  employee_count TEXT,
  headquarters TEXT,
  revenue_range TEXT,
  description TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  linkedin_url TEXT,
  founded_year TEXT,
  
  enrichment_status TEXT DEFAULT 'pending' CHECK (enrichment_status IN ('pending', 'enriched', 'failed')),
  enrichment_error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_lead_enrichment_jobs_user_id ON lead_enrichment_jobs(user_id);
CREATE INDEX idx_lead_enrichment_jobs_status ON lead_enrichment_jobs(status) WHERE status IN ('queued', 'processing');
CREATE INDEX idx_lead_enrichment_rows_job_id ON lead_enrichment_rows(job_id);
CREATE INDEX idx_lead_enrichment_rows_status ON lead_enrichment_rows(enrichment_status);

-- Enable RLS
ALTER TABLE lead_enrichment_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_enrichment_rows ENABLE ROW LEVEL SECURITY;

-- RLS Policies for jobs
CREATE POLICY "Users can view their own jobs"
  ON lead_enrichment_jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own jobs"
  ON lead_enrichment_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own jobs"
  ON lead_enrichment_jobs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all jobs"
  ON lead_enrichment_jobs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role IN ('admin', 'superadmin')
    )
  );

-- RLS Policies for rows
CREATE POLICY "Users can view rows from their jobs"
  ON lead_enrichment_rows FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM lead_enrichment_jobs 
      WHERE lead_enrichment_jobs.id = lead_enrichment_rows.job_id 
      AND lead_enrichment_jobs.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all rows"
  ON lead_enrichment_rows FOR ALL
  USING (true);