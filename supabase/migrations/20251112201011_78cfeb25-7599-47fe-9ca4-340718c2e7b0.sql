-- Drop old tables that have been migrated to custom_wizards
-- All data has been successfully migrated in Phase 1 of the consolidation

-- Drop quick_start_templates table
DROP TABLE IF EXISTS public.quick_start_templates CASCADE;

-- Drop report_templates table
DROP TABLE IF EXISTS public.report_templates CASCADE;

-- Add comment for audit trail
COMMENT ON TABLE public.custom_wizards IS 'Unified table for all wizards (previously quick_start_templates and report_templates)';