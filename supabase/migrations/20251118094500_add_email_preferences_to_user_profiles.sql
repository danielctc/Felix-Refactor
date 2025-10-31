-- Add structured email preference storage for scheduling and subject formatting
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS email_preferences jsonb NOT NULL DEFAULT jsonb_build_object(
    'sendOnFirstBuild', true,
    'sendOnRefresh', true,
    'sendOnWeekly', false,
    'sendOnMajorChange', true,
    'weeklyDay', 'monday',
    'sendTime', '09:00',
    'timezone', 'UTC',
    'subjectTemplate', '[Report] {{title}} — {{date}}'
  );

UPDATE public.user_profiles
SET email_preferences = jsonb_build_object(
    'sendOnFirstBuild', COALESCE((email_preferences ->> 'sendOnFirstBuild')::boolean, true),
    'sendOnRefresh', COALESCE((email_preferences ->> 'sendOnRefresh')::boolean, true),
    'sendOnWeekly', COALESCE((email_preferences ->> 'sendOnWeekly')::boolean, false),
    'sendOnMajorChange', COALESCE((email_preferences ->> 'sendOnMajorChange')::boolean, true),
    'weeklyDay', COALESCE(email_preferences ->> 'weeklyDay', 'monday'),
    'sendTime', COALESCE(email_preferences ->> 'sendTime', '09:00'),
    'timezone', COALESCE(email_preferences ->> 'timezone', 'UTC'),
    'subjectTemplate', COALESCE(email_preferences ->> 'subjectTemplate', '[Report] {{title}} — {{date}}')
  );
