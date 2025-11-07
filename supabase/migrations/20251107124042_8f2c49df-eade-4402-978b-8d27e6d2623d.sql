-- Fix American spelling in quick_start_templates and update params for proper URL prefill

UPDATE public.quick_start_templates
SET 
  type_label = 'Comparison • Specialised',
  params = '{
    "type": "comparison",
    "name": "AWS vs Azure vs GCP",
    "entities": "AWS,Azure,GCP",
    "dimensions": "features,pricing,security,performance,support",
    "focus": "enterprise cloud platforms",
    "detailLevel": "comprehensive",
    "chartDensity": 12,
    "theme": "professional"
  }'::jsonb
WHERE title = 'AWS vs Azure vs GCP';

-- Check for other American spellings in templates
UPDATE public.quick_start_templates
SET description = REPLACE(description, 'organization', 'organisation')
WHERE description LIKE '%organization%';

UPDATE public.quick_start_templates
SET description = REPLACE(description, 'methodologies', 'methodologies')
WHERE description LIKE '%methodologies%';