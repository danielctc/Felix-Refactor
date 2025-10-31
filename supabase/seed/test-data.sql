-- Seed data for local testing
INSERT INTO public.partner (id, name, slug, status)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Seeded Partner',
    'seeded-partner',
    'active'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.dashboard (
    slug,
    tenant_id,
    hash,
    c1_response,
    prompt_version,
    prompt_sha256
)
VALUES (
    'seeded-dashboard',
    '11111111-1111-1111-1111-111111111111',
    'hash-value',
    '{}'::jsonb,
    1,
    'prompt-sha'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.report (
    id,
    slug,
    tenant_id,
    subject,
    status,
    summary,
    content,
    prompt_version,
    prompt_sha256
)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    'seeded-report',
    '11111111-1111-1111-1111-111111111111',
    'Seeded report subject',
    'published',
    'This is a seeded report summary.',
    '{}'::jsonb,
    1,
    'prompt-sha'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.analytics_event (
    id,
    tenant_id,
    event,
    report_slug,
    meta
)
VALUES (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'report_viewed',
    'seeded-report',
    '{}'::jsonb
)
ON CONFLICT (id) DO NOTHING;
