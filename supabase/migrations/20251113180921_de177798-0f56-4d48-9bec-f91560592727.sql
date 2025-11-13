-- Phase 2: Add needs_regeneration flag for contaminated reports
ALTER TABLE report ADD COLUMN IF NOT EXISTS needs_regeneration BOOLEAN DEFAULT FALSE;

-- Create index for quick filtering of reports that need regeneration
CREATE INDEX IF NOT EXISTS idx_report_needs_regeneration ON report(needs_regeneration) WHERE needs_regeneration = TRUE;

-- Add contamination_detected field to track specific contamination issues
ALTER TABLE report ADD COLUMN IF NOT EXISTS contamination_detected TEXT[];

-- Create index for contamination detection
CREATE INDEX IF NOT EXISTS idx_report_contamination ON report USING GIN(contamination_detected) WHERE contamination_detected IS NOT NULL;

-- Function to detect report type mismatches
CREATE OR REPLACE FUNCTION detect_report_type_mismatches()
RETURNS TABLE (
  report_id UUID,
  report_slug TEXT,
  current_report_type TEXT,
  wizard_type TEXT,
  wizard_id UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.slug,
    r.report_type,
    w.wizard_type,
    r.wizard_id
  FROM report r
  INNER JOIN custom_wizards w ON r.wizard_id = w.id
  WHERE r.wizard_id IS NOT NULL 
    AND r.report_type != w.wizard_type
    AND r.report_type IS NOT NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to fix report type mismatches
CREATE OR REPLACE FUNCTION fix_report_type_mismatch(p_report_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_wizard_type TEXT;
  v_wizard_id UUID;
BEGIN
  -- Get wizard type for this report
  SELECT w.wizard_type, r.wizard_id
  INTO v_wizard_type, v_wizard_id
  FROM report r
  INNER JOIN custom_wizards w ON r.wizard_id = w.id
  WHERE r.id = p_report_id;
  
  -- If wizard found, update report type
  IF v_wizard_type IS NOT NULL THEN
    UPDATE report
    SET 
      report_type = v_wizard_type,
      needs_regeneration = TRUE,
      updated_at = NOW()
    WHERE id = p_report_id;
    
    -- Log the change
    INSERT INTO report_audit_log (
      report_id,
      report_slug,
      user_id,
      action,
      changes,
      metadata
    )
    SELECT 
      r.id,
      r.slug,
      auth.uid(),
      'report_type_corrected',
      jsonb_build_object(
        'old_type', r.report_type,
        'new_type', v_wizard_type
      ),
      jsonb_build_object(
        'wizard_id', v_wizard_id,
        'auto_corrected', TRUE
      )
    FROM report r
    WHERE r.id = p_report_id;
    
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to bulk fix all report type mismatches
CREATE OR REPLACE FUNCTION bulk_fix_report_type_mismatches()
RETURNS TABLE (
  fixed_count INTEGER,
  report_slugs TEXT[]
) AS $$
DECLARE
  v_fixed_count INTEGER := 0;
  v_slugs TEXT[];
BEGIN
  WITH fixed_reports AS (
    UPDATE report r
    SET 
      report_type = w.wizard_type,
      needs_regeneration = TRUE,
      updated_at = NOW()
    FROM custom_wizards w
    WHERE r.wizard_id = w.id
      AND r.report_type != w.wizard_type
      AND r.report_type IS NOT NULL
    RETURNING r.id, r.slug
  )
  SELECT COUNT(*)::INTEGER, ARRAY_AGG(slug)
  INTO v_fixed_count, v_slugs
  FROM fixed_reports;
  
  RETURN QUERY SELECT v_fixed_count, v_slugs;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION detect_report_type_mismatches IS 'Detects reports where report_type does not match the wizard wizard_type';
COMMENT ON FUNCTION fix_report_type_mismatch IS 'Fixes a single report type mismatch and marks it for regeneration';
COMMENT ON FUNCTION bulk_fix_report_type_mismatches IS 'Fixes all report type mismatches in bulk and returns count and slugs';