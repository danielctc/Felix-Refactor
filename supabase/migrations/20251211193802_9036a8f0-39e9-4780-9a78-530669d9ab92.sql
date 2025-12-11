-- Drop the check constraint on detail_level
ALTER TABLE report_costs DROP CONSTRAINT IF EXISTS report_costs_detail_level_check;

-- Delete brief and comprehensive rows, keep only balanced
DELETE FROM report_costs WHERE detail_level IN ('brief', 'comprehensive');

-- Update remaining rows to use 'default' as detail_level
UPDATE report_costs SET detail_level = 'default';

-- Add a unique constraint to ensure only one row per report_type
ALTER TABLE report_costs ADD CONSTRAINT report_costs_report_type_unique UNIQUE (report_type);