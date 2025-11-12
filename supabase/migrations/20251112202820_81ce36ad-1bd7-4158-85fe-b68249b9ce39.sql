-- Create user wizard interactions table for favorites and recent usage
CREATE TABLE IF NOT EXISTS public.user_wizard_interactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wizard_id uuid NOT NULL REFERENCES public.custom_wizards(id) ON DELETE CASCADE,
  is_favorite boolean NOT NULL DEFAULT false,
  last_used_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, wizard_id)
);

-- Enable RLS
ALTER TABLE public.user_wizard_interactions ENABLE ROW LEVEL SECURITY;

-- Users can manage their own interactions
CREATE POLICY "Users can manage their own wizard interactions"
ON public.user_wizard_interactions
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX idx_user_wizard_interactions_user_id ON public.user_wizard_interactions(user_id);
CREATE INDEX idx_user_wizard_interactions_wizard_id ON public.user_wizard_interactions(wizard_id);
CREATE INDEX idx_user_wizard_interactions_favorites ON public.user_wizard_interactions(user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX idx_user_wizard_interactions_recent ON public.user_wizard_interactions(user_id, last_used_at DESC) WHERE last_used_at IS NOT NULL;

-- Add trigger for updated_at
CREATE TRIGGER update_user_wizard_interactions_updated_at
BEFORE UPDATE ON public.user_wizard_interactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();