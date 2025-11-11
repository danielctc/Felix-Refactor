-- Add practice_area and is_default columns to report_templates for better organization
ALTER TABLE report_templates
ADD COLUMN practice_area text,
ADD COLUMN is_default boolean DEFAULT false;

-- Add index for faster filtering by practice area
CREATE INDEX idx_report_templates_practice_area ON report_templates(practice_area) WHERE practice_area IS NOT NULL;

-- Add index for filtering default templates
CREATE INDEX idx_report_templates_is_default ON report_templates(is_default) WHERE is_default = true;