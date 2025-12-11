-- Allow users to delete their own failed dashboards
CREATE POLICY "Users can delete their own dashboards" 
ON public.dashboard 
FOR DELETE 
USING (auth.uid() = owner_id);