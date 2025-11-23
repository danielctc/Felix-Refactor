-- Add admin_only flag to guide sections and pages
ALTER TABLE guide_sections ADD COLUMN admin_only boolean DEFAULT false;
ALTER TABLE guide_pages ADD COLUMN admin_only boolean DEFAULT false;

-- Update RLS policies for guide_sections to respect admin_only flag
DROP POLICY IF EXISTS "Anyone can view active guide sections" ON guide_sections;
DROP POLICY IF EXISTS "Authenticated users can manage guide sections" ON guide_sections;

CREATE POLICY "Users can view public active sections"
ON guide_sections
FOR SELECT
USING (
  is_active = true 
  AND (
    admin_only = false 
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'superadmin'::app_role)
  )
);

CREATE POLICY "Admins can manage guide sections"
ON guide_sections
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Update RLS policies for guide_pages to respect admin_only flag
DROP POLICY IF EXISTS "Anyone can view active guide pages" ON guide_pages;
DROP POLICY IF EXISTS "Authenticated users can manage guide pages" ON guide_pages;

CREATE POLICY "Users can view public active pages"
ON guide_pages
FOR SELECT
USING (
  is_active = true 
  AND (
    admin_only = false 
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'superadmin'::app_role)
  )
);

CREATE POLICY "Admins can manage guide pages"
ON guide_pages
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'superadmin'::app_role)
);