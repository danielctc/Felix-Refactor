-- Check and update report_status enum if it exists
DO $$ 
BEGIN
  -- Check if report_status enum exists
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
    -- Add 'failed' value if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM pg_enum 
      WHERE enumtypid = 'report_status'::regtype 
      AND enumlabel = 'failed'
    ) THEN
      ALTER TYPE report_status ADD VALUE 'failed';
    END IF;
  END IF;
END $$;