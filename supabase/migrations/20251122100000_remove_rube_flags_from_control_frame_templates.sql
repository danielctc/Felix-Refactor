-- Remove Rube-related flags from control_frame_templates
UPDATE control_frame_templates
SET updated_at = NOW()
WHERE enable_rube_fallback IS NOT NULL
   OR rube_required IS NOT NULL
   OR max_rube_insights IS NOT NULL;

ALTER TABLE control_frame_templates
  DROP COLUMN IF EXISTS enable_rube_fallback,
  DROP COLUMN IF EXISTS rube_required,
  DROP COLUMN IF EXISTS max_rube_insights;
