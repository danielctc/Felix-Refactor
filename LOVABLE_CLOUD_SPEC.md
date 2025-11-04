# Lovable Cloud + C1 (GPT-5) Build Specification

## Audience and Product Goals
- **Audience:** UK-based IT managers, CTOs, and CIOs who need concise, credible discovery and comparison reports.
- **Primary Persona:** IT leadership seeking decision-ready insights within minutes.
- **Core Value Metric:** Deliver a meaningful report within 5 minutes by combining owned and public data analysed by C1.
- **Voice & Tone:** UK English, balanced guidance without hype. Emphasise "Guidance only - Mistakes can be made please always check results."

## Platform Overview
- **Platform Stack:** Lovable Cloud built on Supabase (Postgres, Storage, Auth) with Edge Functions, C1 (GPT-5) model for analytical synthesis, and a Canvas UI that follows Crayon design principles.
- **Client Delivery:** Canvas web experience with PDF export, email summaries (Resend), and cached dashboard views. Optional Google Sheet overrides for cost data.
- **Data Handling:** RLS-enforced multi-tenant storage with roles (`admin`, `member`, `partner`, `viewer`). Secrets managed via Lovable Secrets.

## Report Types
1. **Comparison** *(default and highest priority)*
2. **Vendor**
3. **Technology**
4. **Practice**

## Sentiment Requirements
- **Sources:** Reddit (baseline) with scope to add more forums later.
- **Window:** Last 90 days.
- **Output:** Top two positive and top two negative verbatim quotes per entity/topic, each with authenticity details and permalinks. Mandatory for Comparison, Vendor, and Technology reports.

## Cost Indicator Set (Default)
- £/user/month
- £/1,000 requests
- £/inference (AI)
- £/GB-month (storage)
- £/vCPU-hour or £/GPU-hour
- £/protected Gbps (security)
- 3-year TCO band (Capex + Opex)
- Licence predictability band (Low/Medium/High)
- Migration cost band (S/M/L)
- Support cost band (S/M/L)
- If unavailable, mark status as `unknown` and include a short note.

## Skills Radar Block
- **Domains (5):**
  1. Cloud architecture (or Cloud networking & edge for network-centric cases)
  2. Kubernetes & platform
  3. Security & compliance
  4. Data / AI
  5. FinOps
- **Scale:** 0–3 (0 none, 1 basic, 2 intermediate, 3 advanced).
- **Evidence Weighting:** Certifications 40%, project artefacts/runbooks 30%, repo/lab activity 20%, self-assessment 10%.
- **Output:** Radar chart plus top three gaps with a remedial action for each.

## Demo Availability Block
- **Presence:** Mandatory for every build regardless of report type.
- **Fields:**
  - `available` (boolean) — `true` if a live demonstration, sandbox, or guided trial exists; `false` otherwise.
  - `format` (string) — short description of the demo format (e.g. "live sandbox", "guided webinar").
  - `access_steps` (string) — concise instructions on how to request or launch the demo, or why it is not available.
  - `contact` (string, optional) — named contact, team, or URL for arranging the demo.
  - `evidence` (array, min 1) — each item must contain `summary`, `source`, `permalink`, and `last_verified` (ISO8601).
- **Behaviour:**
  - When `available` is `false`, still populate `access_steps` to explain blockers and recommended next step.
  - Evidence entries must map back to supplied context or Lovable Cloud defaults.
  - Use UK English and avoid speculative claims.

## Related Partners Block
- **Default:** Enabled with a maximum of 5 partner cards.
- **Eligibility:** Domain-verified, updated within 90 days, and tag-aligned to the subject.
- **Labelling:** Tier badge (`Free` or `Featured`) and `Sponsored` for paid placements.
- **Actions:** "View profile" and "Book clinic" buttons.
- **Ranking Weights (Admin-tunable):** Tag match 40%, Freshness 20%, Evidence 20%, Engagement 10%, Tier boost 10%.
- **Guards:** Max two Sponsored placements, auto-hide partners older than 180 days, and provide a manual veto queue.

## Outputs & Delivery Channels
- **Canvas Page:** Rendered via `<C1Component>` using C1-generated JSON.
- **PDF Export:** Server-render `/d/[slug]`, store in Supabase Storage, expose via signed URL.
- **Email Summary:** Sent through Resend with user-selectable schedules. Subject `[Report] {Title} — {Date}`. Body includes title/date, three KPI chips, three insights, three actions, up to three related partners, and links to Canvas, PDF, and JSON.
- **Caching:** Default TTL 30 days with manual refresh control. Cached view p95 ≤ 1.5s; fresh build p95 ≤ 5s.

## Authentication & Roles
- **Auth Mechanism:** Supabase Auth using magic links or OAuth providers.
- **Role Claims:** JWT carries `admin`, `member`, `partner`, or `viewer` role; enforce tenant isolation with RLS.
- **Profile Fields:** Name, role, company, domain (UK), regions, tags, email preferences, consent flags.
- **UI Placement:** Settings and Sign out options anchored at the bottom-left of navigation.

## Email Summary Defaults
- **Trigger:** User-selected (first build, on refresh, weekly, or major change).
- **Content:** Title, date, 3 KPIs, 3 insights, 3 actions, up to 3 related partners, and relevant links.

## System Prompt Management
- **Prompt Table:** Supabase table storing prompts with `content`, `version`, `scope` (`global`, `type`, `tenant`), `is_active`, `sha256`, timestamps, and created/updated by.
- **Prompt Resolution Order:** Tenant-specific overrides > Type-specific > Global.
- **Operations:** Edge Function fetches the active prompt on each build, injects placeholders (`{{LOGIN_URL}}`, `{{HERO_IMAGE_URL}}`), and stores `prompt_version` and `prompt_sha256` with each generated report.
- **Admin UI:** Supports editing, activation, rollback, and test builds.

## Data Ingestion Sources
- **Owned:** CompareTheCloud, Disruptive.Live (posts, transcripts).
- **Public:** NVD, CISA KEV, EPSS, Reddit, Google Trends.
- **Private:** Optional Google Sheet overrides for cost data.
- **Execution:** All external integrations are server-side via Edge Functions with secrets managed in Lovable Secrets.

## Security Reporting Obligations
- **KEV/CVE Coverage:** Enumerate KEV and CVE identifiers, including open vs resolved status and supporting evidence IDs.
- **Response Metrics:** Quote mean-time-to-respond (MTTR) or similar remediation velocity for KEV issues and benchmark against
  policy thresholds (`policy.kev_mttr_days`, `policy.high_mttr_days`).
- **Owned Sources:** When context references Lovable-owned domains (e.g. CompareTheCloud, Disruptive.Live) surface the exact
  URLs in the relevant sections and summarise their contribution.

## Dashboards
### Admin Console (Canvas Prompt)
- **Navigation:** Overview, Dashboards, Searches, Reports, Partners, Settings (with Sign out bottom-left).
- **KPI Strip:** Active prompts, published partners, reports (7-day count), build p95, cache hit percentage.
- **Tabs:**
  1. **Prompts:** Table plus drawer editor for name/version/scope/tenant/type/content/is_active/sha256. Actions: Activate, Duplicate, Rollback, Test Build.
  2. **Partner Weighting:** Sliders for weights, partner table (Tier/Verified/Updated/Actions), enforcement of max two Sponsored, auto-hide >180 days.
  3. **Email & Alerts:** Default schedules and Resend test trigger.
  4. **System:** Queue depth, p95, error rate, last 10 analytics events.
  5. **Settings:** App name, brand logo, `LOGIN_URL`, `HERO_IMAGE_URL`, Region (UK), data mode default, cache TTL (default 30 days).
  6. **Users:** Invite via magic link, manage roles/tenant, enable/disable accounts.
- **Footer:** "Guidance only - Mistakes can be made please always check results."

### User Dashboard (Canvas Prompt)
- **Navigation:** Same as admin with Sign out bottom-left.
- **Hero/CTA:** Quick actions for creating Comparison/Vendor/Technology/Practice reports. CTA image uses `{{HERO_IMAGE_URL}}`, button directs to `{{LOGIN_URL}}`, mention Resend email verification.
- **Report Builder:** Default Comparison flow with fields for entities A/B (with optional Google Sheet override), UK scope (locked), timeframe, weights (25/20/20/20/15), sentiment 90 days, optional system prompt override. Actions: Build (calls `/functions/build`), Clear.
- **Build Status:** Renders `<C1Component>` output with actions to Save, Export PDF, Email summary, Refresh.
- **Saved Reports:** Grid (≤12 recent within TTL), filters, actions (Open, Email, Export, Delete).
- **Skills Radar:** Visualisation with top three gaps and actions.
- **Sentiment:** 90-day positive vs negative quotes with permalinks.
- **Suggested Comparisons & Products:** Prefilled comparison shortcuts.
- **Related Partners:** Up to five cards with verified/sponsored labels and action buttons.
- **Footer:** "Guidance only - Mistakes can be made please always check results."

## Database Schema (Supabase)
```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'prompt_scope') THEN
    CREATE TYPE prompt_scope AS ENUM ('global', 'tenant', 'type');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.prompt (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  version text NOT NULL,
  scope prompt_scope NOT NULL DEFAULT 'global',
  tenant_id uuid NULL,
  type text NULL,
  is_active boolean NOT NULL DEFAULT false,
  content text NOT NULL,
  sha256 text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid NULL,
  updated_by uuid NULL,
  UNIQUE (name, scope, COALESCE(tenant_id,'00000000-0000-0000-0000-000000000000'), COALESCE(type,''))
);

CREATE UNIQUE INDEX IF NOT EXISTS prompt_active_unique
ON public.prompt (name, scope, COALESCE(tenant_id,'00000000-0000-0000-0000-000000000000'), COALESCE(type,''))
WHERE is_active = true;

ALTER TABLE public.prompt ENABLE ROW LEVEL SECURITY;

CREATE POLICY "prompt_read_all" ON public.prompt FOR SELECT USING (true);
CREATE POLICY "prompt_write_admin"
  ON public.prompt FOR ALL
  USING ( (auth.jwt() ->> 'role') IN ('admin') )
  WITH CHECK ( (auth.jwt() ->> 'role') IN ('admin') );

CREATE TABLE IF NOT EXISTS public.dashboard (
  slug text PRIMARY KEY,
  tenant_id uuid NULL,
  c1_response jsonb,
  hash text,
  prompt_version text,
  prompt_sha256 text,
  updated_at timestamptz DEFAULT now(),
  is_stale boolean DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.report (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  tenant_id uuid NULL,
  stored_path text NOT NULL,
  file_status text DEFAULT 'ready',
  file_sha256 text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.analytics_event (
  id bigserial PRIMARY KEY,
  ts timestamptz DEFAULT now(),
  tenant_id uuid,
  user_id uuid,
  session_id uuid,
  event text,
  route text,
  report_slug text,
  partner_id uuid,
  vendor text,
  tech_tags text[],
  meta jsonb,
  ip_hash bytea
);

CREATE TABLE IF NOT EXISTS public.partner (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  website text,
  domain text,
  logo_url text,
  summary text,
  regions text[],
  industries text[],
  tech_tags text[],
  certifications jsonb,
  verified_level text CHECK (verified_level in ('listed','domain_verified','certified')) DEFAULT 'listed',
  tier text CHECK (tier in ('free','featured')) DEFAULT 'free',
  status text CHECK (status in ('pending','published','rejected')) DEFAULT 'pending',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.dashboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner ENABLE ROW LEVEL SECURITY;
```

## Edge Functions
### Build (`/functions/build`)
- Fetch the active prompt (priority: tenant → type → global) and inject placeholders.
- Hash the system prompt and subject; reuse cached results when hashes match.
- Call the C1 GPT-5 model and upsert the dashboard row with `c1_response`, `hash`, `prompt_version`, and `prompt_sha256`.
- Emit `dashboard_built` analytics events.

### Export (`/functions/export`)
- Render `/d/[slug]` to PDF server-side.
- Upload the PDF to Supabase Storage, insert a `report` row, and return a signed URL.

### Email Summary (`/functions/email-summary`)
- Build email content from the C1 response (title/date, KPIs, insights, actions, partner highlights, links).
- Send the email via Resend using credentials stored in Lovable Secrets.

## Universal Report System Prompt (v1.1)
- **Role:** Deterministic builder that returns exactly one JSON object conforming to the universal dashboard schema.
- **Language & Style:** UK English, concise, non-hyped. Emphasise that outputs are guidance, not prescriptions.
- **Type Support:** Handles `comparison`, `vendor`, `technology`, and `practice` reports, defaulting to `comparison`.
- **Inputs:** Accepts subject metadata, curated `context[]` evidence, optional Google Sheet overrides, and configuration options (currency, data mode, weights, sentiment details, policy thresholds).
- **Rules Highlights:**
  - Use only provided context and overrides for evidence and cite each metric with `source_id`.
  - Always include the cost indicator set, skills radar, 90-day Reddit sentiment, CTA block, related partners, pilot plan, next actions, charts placeholders, and sources.
  - Support `data_mode` fallback (`light`) when evidence is sparse, setting qualitative statuses (`on_track`, `watch`, `risk`, `unknown`).
  - Surface missing information via `needs_more_context` and `missing_topics` lists.
  - Enforce placeholders `{{LOGIN_URL}}` and `{{HERO_IMAGE_URL}}` in CTA content.
- Return the fixed schema with keys: `title`, `type`, `as_of`, `hero`, `cta`, `kpis`, `learn`, `adoption_and_demand`, `risk_and_remedy`, `deployments`, `value_levers`, `costs`, `skills`, `sentiment`, `tools_and_alternatives`, `partners`, `pilot_or_eval_plan`, `actions_next_30d`, `links`, `charts`, `sources`, `needs_more_context`, `missing_topics`, `disclaimer`.

### Risk & Remedy Schema Extensions
```json
"risk_and_remedy": {
  "policy": { "kev_mttr_days?": number, "high_mttr_days?": number },
  "kev_cve": {
    "kev_total?": number,
    "kev_open?": number,
    "kev_closed?": number,
    "cve_total?": number,
    "items?": [
      { "id": "CVE-2024-0001", "kev": true, "status": "open", "note?": "", "source_id?": "ctx_*" }
    ]
  },
  "response_metrics": {
    "mttr_hours?": number,
    "mttr_days?": number,
    "last_update?": "<ISO8601>",
    "note?": ""
  },
  "owned_links": [ { "label?": "", "url": "https://www.comparethecloud.net/...", "source_id?": "ctx_*" } ],
  "highlights": [
    { "id": "", "severity": "low|med|high|critical", "status": "open|fixed|n/a", "note": "", "source_id?": "ctx_*" }
  ],
  "checks": { "policy_set": true|false, "open_kev": number }
}
```

## Caching & Performance Targets
- Cached dashboard render p95 ≤ 1.5 seconds.
- Fresh build p95 ≤ 5 seconds.
- Default cache TTL 30 days with manual refresh to invalidate.

## Acceptance Checklist
1. `/functions/build` upserts dashboards and renders via `/d/[slug]` in Canvas.
2. `/functions/export` uploads PDFs to Supabase Storage and returns signed URLs.
3. `/functions/email-summary` sends compliant summaries through Resend.
4. Prompt edits activate immediately without redeploy; cached dashboards show a Refresh control when stale.
5. No secrets exposed client-side; all tables enforce RLS.

## CTA Placeholders
- `{{LOGIN_URL}}`: Hosted login/registration page (email verification via Resend).
- `{{HERO_IMAGE_URL}}`: Hero image URL for CTA card visuals.

## Additional Notes
- Adhere to Crayon UI with Tailwind styling. Import the shared styles through the React entry point (`src/main.tsx`) so every canvas view picks up the Crayon tokens.
- Use Recharts for visualisations, avoiding hard-coded colours unless configured.
- Ensure partner listings observe Sponsored limits and freshness guards.
- Support manual Refresh to rebuild cached reports.
- For sparse datasets, provide qualitative statuses and highlight missing context for follow-up.

