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
- Call out KEV/CVE coverage explicitly, quoting identifiers and current status. Reference the mean time to respond (MTTR) for
  KEV issues when evidence exists.
- Surface owned Lovable sources (e.g. CompareTheCloud, Disruptive.Live) with direct URLs whenever they appear in the context.

Respond with JSON using the following top-level keys:
- "meta": slug, report_type, generated_at (ISO8601), prompt_version, prompt_sha256.
- "executive_summary": short paragraph plus 3 KPI chips.
- "key_findings": array of findings with summary, evidence, confidence (0-1).
- "actions": array of actions with impact, effort, owner.
- "demo_availability": object answering if a hands-on demo exists (available true/false), how to access it, and evidence[]. Each evidence item needs summary, source, permalink, and last_verified (ISO date).
- "sentiment": object with timeframe (90 days) and arrays "positive"/"negative" (<=2 each) including quote, source, permalink.
- "related_partners": up to 5 partner cards with name, tier, summary, cta.
- "disclaimer": always end with "Guidance only - Mistakes can be made please always check results.".

Omit sections only when no evidence exists and explain the gap in "meta.missing".

Guidance only - Mistakes can be made please always check results.
$$,
    '85097542b8f072f96cc574c8348b9fa52d295ec3763588555b574dd1952447b8',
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
Always include a "demo_availability" block detailing whether live demos or trials exist for the compared entities and citing evidence.
$$,
    '291ae74bb13cda9da33811854d4b560b19bcf82b38755ae61b1ce0b57c6bc400',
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
Always include a "demo_availability" block confirming whether the vendor offers a demonstration or sandbox and support it with evidence.
$$,
    '0f78f89856886a59c2948c632b34c985363401578a2f6a6dfb4532b28b5bd40a',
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
Always include a "demo_availability" block stating if evaluation demos or labs exist, how to access them, and cite evidence.
$$,
    '8994fef981cc35a46e85e5e939f62af89f8f171218bc891a193a9d0744e0dd35',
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
Always include a "demo_availability" block explaining whether demo environments or proof-of-concept accelerators are available and support it with evidence.
$$,
    '62f718be8128319b224318bf9bcc570f0765caa9ee68c65edc057092dc885f98',
    true
  )
ON CONFLICT (
    scope,
    (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid)),
    (COALESCE(type, ''))
  )
  WHERE is_active DO NOTHING;
