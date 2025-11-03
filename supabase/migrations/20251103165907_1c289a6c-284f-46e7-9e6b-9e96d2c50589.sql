-- Add prompt_key column to prompt table
ALTER TABLE public.prompt
ADD COLUMN prompt_key TEXT NOT NULL DEFAULT 'universal_report';

-- Add index for better query performance
CREATE INDEX idx_prompt_key ON public.prompt(prompt_key);

-- Add composite index for common query pattern
CREATE INDEX idx_prompt_lookup ON public.prompt(prompt_key, scope, is_active);