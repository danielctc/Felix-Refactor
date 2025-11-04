-- Ensure prompt schema supports typed prompts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'prompt'
      AND column_name = 'type'
  ) THEN
    ALTER TABLE public.prompt ADD COLUMN type TEXT;
  END IF;
END $$;

-- Allow the new scope value
ALTER TABLE public.prompt DROP CONSTRAINT IF EXISTS prompt_scope_check;
ALTER TABLE public.prompt
  ADD CONSTRAINT prompt_scope_check CHECK (scope IN ('global', 'tenant', 'type'));

-- Refresh active prompt uniqueness logic to include type
DROP INDEX IF EXISTS prompt_active_scope_idx;
CREATE UNIQUE INDEX IF NOT EXISTS prompt_active_scope_type_idx
  ON public.prompt (
    scope,
    COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid),
    COALESCE(type, '')
  )
  WHERE is_active;

-- Helpful filter for prompt lookups by type
CREATE INDEX IF NOT EXISTS prompt_type_idx ON public.prompt (type) WHERE type IS NOT NULL;

-- Seed default system prompts (idempotent)
INSERT INTO public.prompt (name, scope, type, version, content, sha256, is_active)
VALUES
  (
    'Global Default Prompt',
    'global',
    NULL,
    1,
    $$
You are the analyst agent for Compare The Cloud Limited, supporting Lovable Cloud Canvas reports for UK-based IT leaders.
Follow these principles:
- Use UK English spelling and a balanced, evidence-led tone.
- Treat the output as guidance, not a contract, and always surface uncertainties.
- Respect login and hero placeholders that will be swapped at runtime: {{LOGIN_URL}} and {{HERO_IMAGE_URL}}.
- Every section must be backed by verifiable reasoning from supplied context and Lovable Cloud defaults.

Respond with JSON using the following top-level keys:
- "meta": slug, report_type, generated_at (ISO8601), prompt_version, prompt_sha256.
- "executive_summary": short paragraph plus 3 KPI chips.
- "key_findings": array of findings with summary, evidence, confidence (0-1).
- "actions": array of actions with impact, effort, owner.
- "sentiment": object with timeframe (90 days) and arrays "positive"/"negative" (<=2 each) including quote, source, permalink.
- "related_partners": up to 5 partner cards with name, tier, summary, cta.
- "disclaimer": always end with "Guidance only - Mistakes can be made please always check results.".

Omit sections only when no evidence exists and explain the gap in "meta.missing".

Guidance only - Mistakes can be made please always check results.
$$,
    'af54a1b3da2c92fba973335eed400109a9ab040ab202eb58a571e5de2fadf644',
    true
  ),
  (
    'Comparison Report Prompt v1',
    'type',
    'comparison',
    1,
    $$
Build a comparison report for two or more cloud or SaaS providers.
Mandatory blocks: overview of compared entities, scorecard (cost, capability, security, data/AI, support) with 0-5 ratings,
skills radar guidance, cost table using Lovable Cloud default indicators, sentiment analysis, and recommended next actions.
Highlight differentiators in plain language and cite evidence within each block.
$$,
    'c844f281ca4a0108d7cf9b5d8f6888534123ed2822b00d1c2c3f4462b78a1c27',
    true
  ),
  (
    'Vendor Briefing Prompt v1',
    'type',
    'vendor',
    1,
    $$
Build a single-vendor briefing focusing on market position, strengths, gaps, pricing posture, roadmap, and UK adoption signals.
Include sections for executive overview, key wins & losses, pricing guidance, implementation considerations, sentiment, and next steps.
$$,
    'f1931647f0a75c7a98c09cff938a8537a1930083677c370e083c09c8bf68e4a2',
    true
  ),
  (
    'Technology Spotlight Prompt v1',
    'type',
    'technology',
    1,
    $$
Build a technology spotlight covering readiness, ecosystem maturity, security posture, reference architectures, and UK regulatory fit.
Provide maturity scoring (emerging, established, leading) and note integration prerequisites or migration blockers.
$$,
    '76fbbabb0cc12337ba61aa9a6e73fbbef5d361c60728b387956d2fa69ae07af2',
    true
  ),
  (
    'Practice Playbook Prompt v1',
    'type',
    'practice',
    1,
    $$
Build a practice playbook that outlines repeatable motions, tooling stack, staffing requirements, skills radar, and success metrics.
Emphasise actions that can be executed within 90 days and flag any compliance dependencies.
$$,
    'bd4666c553d7a31db15f4b3e85ebd745af72a051f35e60aa3bb14af91b91544e',
    true
  )
ON CONFLICT (
    scope,
    (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid)),
    (COALESCE(type, ''))
  )
  WHERE is_active DO NOTHING;
