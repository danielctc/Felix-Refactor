-- Add owner_id column to dashboard table
ALTER TABLE public.dashboard 
ADD COLUMN owner_id UUID REFERENCES auth.users(id);