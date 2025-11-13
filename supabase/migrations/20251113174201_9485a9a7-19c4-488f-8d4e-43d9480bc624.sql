-- Fix security warning: Add search_path to function
DROP FUNCTION IF EXISTS increment_prompt_usage(UUID, UUID);

CREATE OR REPLACE FUNCTION increment_prompt_usage(p_prompt_id UUID DEFAULT NULL, p_wizard_id UUID DEFAULT NULL)
RETURNS void AS $$
BEGIN
  IF p_prompt_id IS NOT NULL THEN
    UPDATE prompt 
    SET usage_count = COALESCE(usage_count, 0) + 1,
        last_used_at = NOW()
    WHERE id = p_prompt_id;
  END IF;
  
  IF p_wizard_id IS NOT NULL THEN
    UPDATE custom_wizards
    SET usage_count = COALESCE(usage_count, 0) + 1,
        last_used_at = NOW()
    WHERE id = p_wizard_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;