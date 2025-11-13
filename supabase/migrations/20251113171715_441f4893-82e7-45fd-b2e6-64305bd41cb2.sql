-- Phase 3: Report Audit Trail System
-- Create report_audit_log table to track all report actions
CREATE TABLE IF NOT EXISTS report_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES report(id) ON DELETE CASCADE,
  report_slug TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT,
  action TEXT NOT NULL,
  changes JSONB DEFAULT '{}'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_report_audit_report_id ON report_audit_log(report_id);
CREATE INDEX IF NOT EXISTS idx_report_audit_report_slug ON report_audit_log(report_slug);
CREATE INDEX IF NOT EXISTS idx_report_audit_user_id ON report_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_report_audit_action ON report_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_report_audit_created_at ON report_audit_log(created_at DESC);

-- Enable RLS
ALTER TABLE report_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for report_audit_log
-- Admins can view all audit logs
CREATE POLICY "Admins can view all audit logs"
ON report_audit_log FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Users can view audit logs for their own reports
CREATE POLICY "Users can view audit logs for their own reports"
ON report_audit_log FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM report 
    WHERE report.id = report_audit_log.report_id 
    AND report.user_id = auth.uid()
  )
);

-- Service role can insert audit logs
CREATE POLICY "Service role can insert audit logs"
ON report_audit_log FOR INSERT
TO authenticated
WITH CHECK (true);

-- Create a helper function to log report actions
CREATE OR REPLACE FUNCTION log_report_action(
  _report_id UUID,
  _report_slug TEXT,
  _user_id UUID,
  _action TEXT,
  _changes JSONB DEFAULT '{}'::jsonb,
  _metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _audit_id UUID;
  _user_email TEXT;
BEGIN
  -- Get user email if user_id is provided
  IF _user_id IS NOT NULL THEN
    SELECT email INTO _user_email
    FROM auth.users
    WHERE id = _user_id;
  END IF;

  -- Insert audit log entry
  INSERT INTO report_audit_log (
    report_id,
    report_slug,
    user_id,
    user_email,
    action,
    changes,
    metadata
  )
  VALUES (
    _report_id,
    _report_slug,
    _user_id,
    _user_email,
    _action,
    _changes,
    _metadata
  )
  RETURNING id INTO _audit_id;

  RETURN _audit_id;
END;
$$;