-- Phase 2: Add wizard_id to quick_start_templates
ALTER TABLE quick_start_templates 
ADD COLUMN wizard_id UUID REFERENCES custom_wizards(id) ON DELETE SET NULL;

-- Add index for performance
CREATE INDEX idx_quick_start_templates_wizard_id 
ON quick_start_templates(wizard_id);

-- Phase 5: Get the Cloud Repatriation wizard ID and create Quick Start Template
-- First, find the Cloud Repatriation wizard
DO $$
DECLARE
  cloud_repat_wizard_id UUID;
BEGIN
  -- Get the wizard ID
  SELECT id INTO cloud_repat_wizard_id
  FROM custom_wizards
  WHERE slug = 'cloud-repatriation-wizard'
  LIMIT 1;

  -- Only insert if wizard exists
  IF cloud_repat_wizard_id IS NOT NULL THEN
    INSERT INTO quick_start_templates (
      title,
      description,
      type_label,
      icon_name,
      params,
      wizard_id,
      is_featured,
      featured_order,
      is_active,
      coming_soon
    ) VALUES (
      'Cloud Repatriation Planner',
      'Plan and cost your move from public cloud to on-premises, colocation, or private cloud infrastructure',
      'Practice • Cloud Strategy',
      'CloudCog',
      jsonb_build_object('wizardId', cloud_repat_wizard_id),
      cloud_repat_wizard_id,
      true,
      5,
      true,
      false
    )
    ON CONFLICT DO NOTHING;
  END IF;
END $$;