-- Drop old duplicate policies for featured-content bucket
DROP POLICY IF EXISTS "Admins can upload featured content images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update featured content images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete featured content images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view featured content images" ON storage.objects;

-- Ensure the correct policies exist (recreate to be safe)
DROP POLICY IF EXISTS "Admins can upload to featured-content" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update featured-content" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete from featured-content" ON storage.objects;
DROP POLICY IF EXISTS "Public can view featured-content" ON storage.objects;

-- Recreate clean policies
CREATE POLICY "Admins can upload to featured-content"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'featured-content' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update featured-content"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'featured-content' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete from featured-content"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'featured-content' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Public can view featured-content"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'featured-content');