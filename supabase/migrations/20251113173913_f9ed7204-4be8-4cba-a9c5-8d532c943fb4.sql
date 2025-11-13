-- PHASE 0: Fix Accountancy Wizard Configuration
UPDATE custom_wizards 
SET wizard_type = 'vendor',
    slug = 'accountancy-systems-vendor-uk',
    updated_at = NOW()
WHERE slug = 'accountancy-systems-research-uk';

-- PHASE 2: Add Prompt Usage Tracking
ALTER TABLE report 
ADD COLUMN IF NOT EXISTS prompt_id UUID REFERENCES prompt(id),
ADD COLUMN IF NOT EXISTS wizard_id UUID REFERENCES custom_wizards(id);

CREATE INDEX IF NOT EXISTS idx_report_prompt_id ON report(prompt_id);
CREATE INDEX IF NOT EXISTS idx_report_wizard_id ON report(wizard_id);

ALTER TABLE prompt 
ADD COLUMN IF NOT EXISTS usage_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMPTZ;

-- Create function to increment prompt usage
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PHASE 6: Fix duplicate active prompts before creating unique index
-- Keep only the most recent active prompt per scope, deactivate others
WITH ranked_prompts AS (
  SELECT id, scope, created_at,
         ROW_NUMBER() OVER (PARTITION BY scope ORDER BY created_at DESC) as rn
  FROM prompt
  WHERE is_active = true
)
UPDATE prompt
SET is_active = false
WHERE id IN (
  SELECT id FROM ranked_prompts WHERE rn > 1
);

-- Now create the unique index
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_prompt_per_scope
ON prompt (scope)
WHERE is_active = true;