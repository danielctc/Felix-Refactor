-- Add image columns to bento_layout for per-component images
ALTER TABLE bento_layout
ADD COLUMN image_url TEXT,
ADD COLUMN image_alt TEXT,
ADD COLUMN video_url TEXT;

-- Create storage bucket for bento component images
INSERT INTO storage.buckets (id, name, public)
VALUES ('bento-images', 'bento-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for bento-images bucket
CREATE POLICY "Admins can manage bento images"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'bento-images' 
  AND has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  bucket_id = 'bento-images' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Anyone can view bento images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'bento-images');

-- Create report_templates table
CREATE TABLE report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  report_type TEXT NOT NULL,
  template_data JSONB NOT NULL,
  is_public BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger for updated_at on report_templates
CREATE TRIGGER update_report_templates_updated_at
  BEFORE UPDATE ON report_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS policies for report_templates
ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public templates and their own"
ON report_templates FOR SELECT
TO authenticated
USING (
  is_active = true 
  AND (is_public = true OR created_by = auth.uid())
);

CREATE POLICY "Users can create their own templates"
ON report_templates FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own templates"
ON report_templates FOR UPDATE
TO authenticated
USING (created_by = auth.uid());

CREATE POLICY "Users can delete their own templates"
ON report_templates FOR DELETE
TO authenticated
USING (created_by = auth.uid());

CREATE POLICY "Admins can manage all templates"
ON report_templates FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));