# Report Experience Implementation Tasks

This backlog collects concrete follow-up stories derived from the reports UX + prompt management discussion. Each task is scoped for its own pull request.

## 1. Descriptive slug generation & reuse
- [x] Extend the report builder form to compose default slugs from subject, audience, timeframe, and report type inputs before slugifying.
- [x] Preserve manual overrides while ensuring deterministic slugs feed the Supabase upsert/cache flow.
- [x] Add regression coverage proving identical inputs reuse the cached payload and do not create duplicate rows.

## 2. Prebuild & cache high-value reports
- [x] Create a job or script that iterates over a curated list of slugs and triggers the build edge function (via Supabase client or REST call).
- [x] Record cache hit/miss analytics so the dashboard can highlight when a report is fresh versus recycled.
- [x] Document the operational runbook for refreshing the prebuilt inventory (where to configure slugs, when to run the job).

## 3. Guided report brief & context capture
- [x] Replace the free-form subject textarea with a guided brief wizard (entity, goal, audience, tone, timeframe, comparison targets) and serialize the selections into the existing payload fields.
- [x] Surface reusable context bundles: checklist picker backed by stored `{id,title,source_url,excerpt,tags}` entries and a lightweight interface for saving new bundles.
- [x] Provide a payload preview panel so advanced operators can inspect the final subject, context, weights, and sentiment options before triggering a build.

## 4. Reports landing page visual refresh
- [x] Wire a `reports-page` wrapper class through the route and tailor typography/spacing via scoped Tailwind layers.
- [x] Redesign report cards to feature preview imagery, descriptive slugs, sentiment/report-type badges, and "last refreshed" timestamps.
- [x] Introduce highlighted variants (e.g., "Recommended" badge + accent border) for popular reports while keeping the layout responsive and accessible.

## 5. Prompt management & override quality of life
- [ ] Expand the `public.prompt` table admin tooling with richer diff/version history and quick-apply buttons for common variants (comparison, sentiment deep dive, etc.).
- [ ] Ensure the system prompt override textarea supports templates or snippets so operators can test mega prompts without manual copy/paste.
- [ ] Audit the edge function prompt assembly to confirm chart/color directives stay centralized in the managed prompts, reducing per-build boilerplate.

