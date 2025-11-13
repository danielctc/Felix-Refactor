-- Phase 2: Fix Report Generation Slug Mismatch
-- Add tracking columns for report regeneration
ALTER TABLE report ADD COLUMN IF NOT EXISTS original_slug TEXT;
ALTER TABLE report ADD COLUMN IF NOT EXISTS generation_count INTEGER DEFAULT 1;

-- Create index for faster original slug lookups
CREATE INDEX IF NOT EXISTS idx_report_original_slug ON report(original_slug) WHERE original_slug IS NOT NULL;

-- Update existing reports to set original_slug to current slug if null
UPDATE report 
SET original_slug = slug 
WHERE original_slug IS NULL;