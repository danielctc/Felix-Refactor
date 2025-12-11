-- Fix Function Search Path Mutable warnings
-- These functions are missing SET search_path which can lead to search path injection attacks

-- Fix detect_report_type_mismatches
CREATE OR REPLACE FUNCTION public.detect_report_type_mismatches()
RETURNS TABLE(report_id uuid, report_slug text, current_report_type text, wizard_type text, wizard_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
$function$;

-- Fix fix_report_type_mismatch
CREATE OR REPLACE FUNCTION public.fix_report_type_mismatch(p_report_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
$function$;

-- Fix bulk_fix_report_type_mismatches
CREATE OR REPLACE FUNCTION public.bulk_fix_report_type_mismatches()
RETURNS TABLE(fixed_count integer, report_slugs text[])
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
$function$;

-- Fix create_report_version
CREATE OR REPLACE FUNCTION public.create_report_version()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  next_version INTEGER;
BEGIN
  -- Get the next version number
  SELECT COALESCE(MAX(version_number), 0) + 1
  INTO next_version
  FROM public.report_versions
  WHERE report_id = OLD.id;

  -- Insert the old version as a snapshot
  INSERT INTO public.report_versions (
    report_id,
    report_slug,
    version_number,
    title,
    content,
    report_type,
    detail_level,
    created_by,
    change_description
  ) VALUES (
    OLD.id,
    OLD.slug,
    next_version,
    OLD.title,
    OLD.content,
    OLD.report_type,
    OLD.detail_level,
    auth.uid(),
    'Auto-saved before update'
  );

  RETURN NEW;
END;
$function$;