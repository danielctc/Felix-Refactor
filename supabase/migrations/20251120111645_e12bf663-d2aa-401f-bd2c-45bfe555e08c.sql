-- Phase 1: Simplify RLS policies for custom_wizards table
-- Remove conflicting policy that requires user_profiles join
DROP POLICY IF EXISTS "Users can view published wizards" ON public.custom_wizards;

-- Update the remaining policy to allow superadmins full access
DROP POLICY IF EXISTS "Authenticated users can view published wizards" ON public.custom_wizards;

CREATE POLICY "Authenticated users can view published wizards"
ON public.custom_wizards
FOR SELECT
TO authenticated
USING (
  -- Superadmins can see all wizards
  has_role(auth.uid(), 'superadmin')
  OR 
  -- Regular users can see published and active wizards
  (is_published = true AND is_active = true)
);