-- Enable users to view their own dashboards
CREATE POLICY "Users can view their own dashboards"
ON public.dashboard
FOR SELECT
USING (
  auth.uid() = owner_id
  OR tenant_id IN (
    SELECT tenant_id 
    FROM public.user_roles 
    WHERE user_id = auth.uid()
  )
);

-- Enable users to create dashboards
CREATE POLICY "Users can create their own dashboards"
ON public.dashboard
FOR INSERT
WITH CHECK (auth.uid() = owner_id);

-- Enable users to update their own dashboards
CREATE POLICY "Users can update their own dashboards"
ON public.dashboard
FOR UPDATE
USING (auth.uid() = owner_id);