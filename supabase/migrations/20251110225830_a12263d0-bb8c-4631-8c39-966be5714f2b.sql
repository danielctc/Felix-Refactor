-- Create storage bucket for featured content images
INSERT INTO storage.buckets (id, name, public)
VALUES ('featured-content', 'featured-content', true)
ON CONFLICT (id) DO NOTHING;

-- Create table for featured content settings
CREATE TABLE IF NOT EXISTS public.featured_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'Featured Content',
  description TEXT NOT NULL DEFAULT 'Discover insights and analytics',
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.featured_content ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read active featured content
CREATE POLICY "Anyone can view active featured content"
ON public.featured_content
FOR SELECT
USING (is_active = true);

-- Only admins can manage featured content
CREATE POLICY "Admins can manage featured content"
ON public.featured_content
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

-- Storage policies for featured content bucket
CREATE POLICY "Anyone can view featured content images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'featured-content');

CREATE POLICY "Admins can upload featured content images"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'featured-content' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

CREATE POLICY "Admins can update featured content images"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'featured-content' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

CREATE POLICY "Admins can delete featured content images"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'featured-content' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

-- Insert default featured content
INSERT INTO public.featured_content (title, description, is_active)
VALUES ('Featured Content', 'Discover insights and analytics', true)
ON CONFLICT DO NOTHING;

-- Create trigger for updated_at
CREATE TRIGGER update_featured_content_updated_at
BEFORE UPDATE ON public.featured_content
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();