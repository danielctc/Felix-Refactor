-- Add type column to prompt table for report type filtering
ALTER TABLE public.prompt
ADD COLUMN type TEXT;

-- Add index for type column
CREATE INDEX idx_prompt_type ON public.prompt(type);

-- Update existing composite index to include type
DROP INDEX IF EXISTS idx_prompt_lookup;
CREATE INDEX idx_prompt_lookup ON public.prompt(prompt_key, scope, type, is_active);