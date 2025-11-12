-- Add 'comparison' to the allowed wizard_type values
ALTER TABLE custom_wizards 
DROP CONSTRAINT IF EXISTS custom_wizards_wizard_type_check;

ALTER TABLE custom_wizards 
ADD CONSTRAINT custom_wizards_wizard_type_check 
CHECK (wizard_type = ANY (ARRAY['practice'::text, 'technology'::text, 'vendor'::text, 'agile'::text, 'comparison'::text]));