-- Add category column to research_reports table
ALTER TABLE research_reports 
ADD COLUMN IF NOT EXISTS category TEXT;

-- Create an index for better query performance
CREATE INDEX IF NOT EXISTS idx_research_reports_category ON research_reports(category);

-- Update the fair use report to compliance category
UPDATE research_reports 
SET category = 'compliance'
WHERE id = 'dc8ffa74-9272-431d-a4ce-7dce8749a308';