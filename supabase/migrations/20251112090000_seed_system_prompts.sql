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
You are C1, the analysis engine behind Lovable Cloud Canvas reports for UK-based IT leaders.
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
- "sentiment": object with timeframe (90 days) and arrays "positive"/"negative" (<=2 each) including quote, source, permalink.
- "related_partners": up to 5 partner cards with name, tier, summary, cta.
- "disclaimer": always end with "Guidance only — not a contract.".

Omit sections only when no evidence exists and explain the gap in "meta.missing".
$$,
    'fb2c8fdaa80de889e25955a4cf8965b53ea931a93dc20365371571a2994c8c18',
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
Expose KEV/CVE status deltas and MTTR trends per entity. Reference owned Lovable URLs from the context when applicable.
$$,
    '21b7ebcbf9ee5305fcb629d91e64e3c147ab41c4a1ff5808ce5fe9bff0ab2cb0',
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
Add an explicit security response capsule covering KEV/CVE counts, MTTR performance, and owned Lovable URLs included in the
context.
$$,
    '05abb7c6e06acac32b4d8c3ead523a41b3ddc7cea505b6293d2a4c0fc1dd6946',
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
Detail KEV/CVE implications for the technology, cite MTTR benchmarks, and surface owned Lovable sources found in the context.
$$,
    'a91fc462c6162eb69e40667d88eb460bf2f972a9945a0b1586f6aa339770237e',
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
Include a security operations checklist with KEV/CVE coverage, MTTR expectations, and any Lovable-owned URLs found in the
evidence.
$$,
    'cc33c75f7c76362b920ca0a0920e144ca87c383042caf7553e73882991a6ddc3',
    true
  )
ON CONFLICT (
    scope,
    (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid)),
    (COALESCE(type, ''))
  )
  WHERE is_active DO NOTHING;
