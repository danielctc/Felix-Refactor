# Report Experience Follow-up Tasks

## 1. Descriptive slug generation
- Extend the report builder form logic to compose default slugs from subject, audience, timeframe, and report type inputs before slugifying.
- Preserve manual overrides while ensuring the deterministic slug feeds the Supabase upsert/cache flow.
- Add regression coverage that confirms rebuilding a report with identical inputs reuses the cached payload.

## 2. Prebuild high-value reports for cache readiness
- Create a job or script that iterates over a curated list of slugs and triggers the build edge function.
- Record cache hit/miss analytics so the dashboard can highlight when a report is fresh versus recycled.
- Document operational steps for refreshing the prebuilt inventory.

## 3. Reports landing page visual refresh
- Add wrapper class wiring (`reports-page`) to the route and style it to feature rich previews, badges, and last-updated indicators.
- Introduce highlighted variants for popular or recommended reports to drive engagement.
- Ensure cards remain accessible/responsive while surfacing descriptive slugs and summaries.

## 4. Context capture and reuse improvements
- Build UI affordances for selecting reusable context bundles and serializing them into the build payload.
- Provide a payload preview so advanced operators can inspect the derived context/weights.
- Add migration or storage updates for saving curated bundles tied to tenants.
