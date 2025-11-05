-- Add advanced_builder_enabled field to user_profiles
ALTER TABLE public.user_profiles
ADD COLUMN advanced_builder_enabled boolean NOT NULL DEFAULT false;

-- Add comment explaining the field
COMMENT ON COLUMN public.user_profiles.advanced_builder_enabled IS 'Controls access to the expensive Advanced Report Builder feature';