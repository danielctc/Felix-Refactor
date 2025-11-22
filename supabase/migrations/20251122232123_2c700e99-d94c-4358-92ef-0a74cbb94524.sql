
-- Drop existing policies for topic_monitors
DROP POLICY IF EXISTS "Users can create their own monitors" ON topic_monitors;
DROP POLICY IF EXISTS "Users can update their own monitors" ON topic_monitors;
DROP POLICY IF EXISTS "Users can delete their own monitors" ON topic_monitors;
DROP POLICY IF EXISTS "Users can view their own monitors" ON topic_monitors;

-- Add a column to track admin-created monitors
ALTER TABLE topic_monitors 
ADD COLUMN IF NOT EXISTS is_global boolean DEFAULT false;

-- Premium users and admins can create monitors
CREATE POLICY "Premium users and admins can create monitors"
ON topic_monitors
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id AND
  (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'superadmin'::app_role) OR
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_id = auth.uid() 
      AND is_premium = true
    )
  )
);

-- Users can see their own monitors + admin-created global monitors
CREATE POLICY "Users can view their monitors and global monitors"
ON topic_monitors
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR 
  (is_global = true AND EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = topic_monitors.user_id 
    AND role IN ('admin'::app_role, 'superadmin'::app_role)
  ))
);

-- Users can only update their own monitors
CREATE POLICY "Users can update their own monitors"
ON topic_monitors
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Users can only delete their own monitors
CREATE POLICY "Users can delete their own monitors"
ON topic_monitors
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
