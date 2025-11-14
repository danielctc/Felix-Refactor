-- Rename design_tokens table to design_system
ALTER TABLE public.design_tokens RENAME TO design_system;

-- Update the unique constraint name to match new table name
ALTER INDEX design_tokens_name_key RENAME TO design_system_name_key;

-- The RLS policies will automatically follow the renamed table
-- The triggers will automatically follow the renamed table