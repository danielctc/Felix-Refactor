-- Add DELETE policy for prospect_lists
CREATE POLICY "Users can delete their own prospect lists"
ON prospect_lists
FOR DELETE
USING (auth.uid() = user_id);