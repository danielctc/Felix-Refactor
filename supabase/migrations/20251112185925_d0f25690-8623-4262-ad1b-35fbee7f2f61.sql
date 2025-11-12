-- Add a more permissive RLS policy for authenticated users to access wizards during testing
-- This allows any authenticated user to view active and published wizards
-- without requiring user_profiles.status check

DROP POLICY IF EXISTS "Authenticated users can view published wizards" ON public.custom_wizards;

CREATE POLICY "Authenticated users can view published wizards"
ON public.custom_wizards
FOR SELECT
TO authenticated
USING (
  is_published = true 
  AND is_active = true
);

-- Keep the existing admin policy for full management
-- (Already exists, just documenting)
-- "Admins can manage custom wizards" policy remains unchanged