-- Add metadata fields to prompts for control frames and authoring context
ALTER TABLE public.prompt
  ADD COLUMN IF NOT EXISTS short_title TEXT,
  ADD COLUMN IF NOT EXISTS version_note TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS control_frame_template TEXT;

-- Backfill defaults for new metadata fields
UPDATE public.prompt
SET
  role = COALESCE(role, 'system'),
  short_title = COALESCE(short_title, prompt_key),
  version_note = COALESCE(version_note, ''),
  control_frame_template = COALESCE(control_frame_template, '{}')
WHERE
  role IS NULL
  OR short_title IS NULL
  OR version_note IS NULL
  OR control_frame_template IS NULL;

UPDATE public.prompt
SET short_title = name
WHERE
  name IS NOT NULL
  AND (short_title IS NULL OR short_title = prompt_key);

UPDATE public.prompt
SET version_note = 'Initial seeded control frame'
WHERE version_note IS NULL OR version_note = '';

UPDATE public.prompt
SET control_frame_template = $$
{
  "messages": [
    {
      "role": "system",
      "content": [
        {
          "type": "text",
          "text": "Follow the prompt content to orchestrate the Canvas control frame."
        }
      ]
    }
  ]
}
$$
WHERE control_frame_template IS NULL OR control_frame_template = '{}'::text;

ALTER TABLE public.prompt
  ALTER COLUMN role SET DEFAULT 'system';

UPDATE public.prompt
SET role = 'system'
WHERE role IS NULL;

ALTER TABLE public.prompt
  ALTER COLUMN role SET NOT NULL;
