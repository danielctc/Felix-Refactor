-- Add error tracking columns to report table if they don't exist
DO $$ 
BEGIN
  -- Add error_message column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'report' AND column_name = 'error_message'
  ) THEN
    ALTER TABLE report ADD COLUMN error_message TEXT;
  END IF;

  -- Add status column with default 'published'
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'report' AND column_name = 'status'
  ) THEN
    ALTER TABLE report ADD COLUMN status TEXT DEFAULT 'published' CHECK (status IN ('published', 'failed', 'draft'));
  END IF;
END $$;