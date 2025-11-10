-- Enable RLS policies for featured-content storage bucket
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