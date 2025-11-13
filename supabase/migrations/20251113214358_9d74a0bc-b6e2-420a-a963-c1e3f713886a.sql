-- Add expires_at column to report and dashboard tables
ALTER TABLE report ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE dashboard ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;

-- Set expires_at to 90 days from created_at for existing reports
UPDATE report SET expires_at = created_at + INTERVAL '90 days' WHERE expires_at IS NULL;
UPDATE dashboard SET expires_at = created_at + INTERVAL '90 days' WHERE expires_at IS NULL;

-- Create function to auto-set expiry on insert (90 days)
CREATE OR REPLACE FUNCTION set_report_expiry()
RETURNS TRIGGER AS $$
BEGIN
  NEW.expires_at = NEW.created_at + INTERVAL '90 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to auto-set expiry on report insert
DROP TRIGGER IF EXISTS set_report_expiry_trigger ON report;
CREATE TRIGGER set_report_expiry_trigger
BEFORE INSERT ON report
FOR EACH ROW
EXECUTE FUNCTION set_report_expiry();

-- Add triggers to auto-set expiry on dashboard insert
DROP TRIGGER IF EXISTS set_dashboard_expiry_trigger ON dashboard;
CREATE TRIGGER set_dashboard_expiry_trigger
BEFORE INSERT ON dashboard
FOR EACH ROW
EXECUTE FUNCTION set_report_expiry();