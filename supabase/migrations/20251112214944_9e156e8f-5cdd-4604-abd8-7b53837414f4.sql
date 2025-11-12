-- Add created_by column to report_context_bundle for authorization
ALTER TABLE report_context_bundle 
ADD COLUMN created_by uuid REFERENCES auth.users(id);

-- Set existing bundles to have no owner (they can be accessed by anyone)
-- New bundles will have the creator's ID automatically set