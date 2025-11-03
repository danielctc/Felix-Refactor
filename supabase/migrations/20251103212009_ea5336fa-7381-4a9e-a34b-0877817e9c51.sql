-- Add unique constraint to design_tokens name column to support upserts
ALTER TABLE public.design_tokens
ADD CONSTRAINT design_tokens_name_key UNIQUE (name);