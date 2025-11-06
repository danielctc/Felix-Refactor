-- Add practice_area and is_template columns to prompts table
ALTER TABLE prompt 
ADD COLUMN IF NOT EXISTS practice_area VARCHAR(50),
ADD COLUMN IF NOT EXISTS is_template BOOLEAN DEFAULT false;

-- Create index for better filtering performance
CREATE INDEX IF NOT EXISTS idx_prompts_practice_area ON prompt(practice_area);

-- Add helpful comment
COMMENT ON COLUMN prompt.practice_area IS 'Practice area for the prompt (e.g., agile, devsecops, cloud) - used for filtering and organization';
COMMENT ON COLUMN prompt.is_template IS 'Marks prompts as cloneable templates for other practice areas';