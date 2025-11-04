# Pull request audit – November 2025

This document reviews the recently merged pull requests that landed on the `work` branch in late October and early November 2025. For each change set we double-check current usage in the codebase and flag any follow-up actions so we can decide whether to keep the work as-is or plan a replacement.

## Summary table

| PR | Focus | Key touchpoints | Status | Notes |
| --- | --- | --- | --- | --- |
| #141 | Marketing landing revamp | `src/pages/Landing.tsx` | Keep | New hero, storytelling, and Supabase-aware CTAs are wired into the default `/` route. |
| #140 | Generated dashboard route & C1 proxy | `src/pages/GeneratedDashboard.tsx`, `supabase/functions/c1/index.ts` | Keep (monitor) | Route renders correctly and calls the new Thesys proxy; ensure the upstream C1 model identifier and API key stay current. |
| #139 | Review of Thesys repo summary | `docs/thesys-repo-summary-review.md` | Keep | Document still reads as an accurate critique; no code coupling. |
| #138 / #137 | C1 component partner enhancements | `src/components/C1Component.tsx`, unit tests | Keep | Component powers `/d/:slug` dashboards; tests still cover eligibility logic. |
| #134 | Reports grid & actions surface | `src/features/reports/ReportsGrid.tsx` | Keep | Grid feeds the `/reports` route and hooks into export/email utilities. |
| #131 | Dashboard footer disclaimer | `src/components/DashboardLayout.tsx`, footer tests | Keep | Disclaimer continues to render on user/admin canvases. |
| #129 | Email schedule settings | `src/pages/Settings.tsx`, `supabase/functions/email-summary/index.ts` | Keep (follow-up) | Functionality is active but logs show overnight email jobs still see 403s when npm registry blocks audit; configure proxy if we want clean logs. |
| #128 / #127 | Navigation overhaul | `src/components/AppSidebar.tsx` | Keep (revisit flag) | For now admin navigation is forced on via a feature flag; capture a task to remove the override once role checks are stable. |
| #107 / #108 | Overnight CI tooling | `.github/workflows/overnight.yml`, `docs/overnight/*` | Keep | Logs document known npm 403s; they are useful diagnostics even though the audit step fails under current registry policy. |

## Detailed notes

### PR #141 – Improve UI design and build tools
- `Landing.tsx` now handles the marketing experience, stat cards, workflow steps, testimonial, and three CTAs while honouring Supabase session state and the `useAppSettings` hook for login URLs.【F:src/pages/Landing.tsx†L1-L200】
- Recommendation: Keep. The page is the public entry point and meshes with the rest of the navigation.

### PR #140 – Create `/dashboard` route and Thesys proxy
- The generated dashboard route renders a GenUI component, handles prompt submission, and calls the new `/api/c1` edge function.【F:src/pages/GeneratedDashboard.tsx†L1-L102】
- The Supabase edge function forwards prompts to the Thesys API with a configurable API key and defensive error logging.【F:supabase/functions/c1/index.ts†L1-L84】
- Recommendation: Keep, but monitor the Thesys model name and credentials so the route keeps working as the upstream API evolves.

### PR #139 – Review of Thesys GitHub repositories summary
- The markdown critique remains applicable and does not affect runtime code.【F:docs/thesys-repo-summary-review.md†L1-L26】
- Recommendation: Keep.

### PRs #138 and #137 – Enhance `C1Component`

- The retired admin prompts hashing helper has been removed (`src/features/admin/prompts/utils.ts`) so the bundle no longer carries dead code.
- The C1 dashboard is now composed from feature-scoped cards under `src/features/dashboards/c1/components/`, with partner weighting logic in `src/features/dashboards/c1/partners.ts` to support `/d/:slug` dashboards and exports.【F:src/components/C1Component.tsx†L1-L52】【F:src/features/dashboards/c1/partners.ts†L1-L142】
- Dashboard `/d/:slug` consumes the component and the export helpers introduced in PR #130, so the richer rendering is still active.【F:src/pages/Dashboard.tsx†L1-L170】
- Recommendation: Keep.

### PR #134 – Implement reports grid component and features
- The reports grid filters recent reports, exposes quick actions (open, email, export, delete), and relies on the shared report action hooks.【F:src/features/reports/ReportsGrid.tsx†L1-L200】
- The `/reports` page continues to render the grid, and the associated tests provide coverage.
- Recommendation: Keep.

### PR #131 – Add dashboard footer disclaimer
- The shared dashboard layout renders the "Guidance only - Mistakes can be made please always check results." disclaimer unless a consumer overrides the footer.【F:src/components/DashboardLayout.tsx†L1-L68】
- Vitest coverage confirms both the user and admin canvases still display the footer.【F:src/pages/__tests__/FooterDisclaimer.test.tsx†L1-L55】
- Recommendation: Keep.

### PR #129 – Extend settings with email schedule options
- Adds email preference controls plus a Resend-based edge function. Nothing else in the tree supersedes it, so the work stays relevant.【F:supabase/functions/email-summary/index.ts†L87-L240】
- Overnight npm audit logs still show 403 responses, signalling our CI proxy gap.【F:docs/overnight/2025-10-31/npm-audit-production.log†L1-L6】 Consider supplying registry credentials rather than deleting the tooling.
- Recommendation: Keep, but track the registry access issue separately.

### PRs #128 and #127 – Update `AppSidebar` navigation entries
- The sidebar now exposes Dashboards, Searches, and the full admin cluster, but `FORCE_ADMIN_VISIBILITY` keeps admin links visible even without the Supabase role result.【F:src/components/AppSidebar.tsx†L73-L145】
- Recommendation: Keep while the admin area is under construction, and raise a follow-up to remove the override when role checks settle.

### PRs #107 and #108 – Overnight CI checks and logging
- Overnight workflow plus local logs capture lint, type-check, build, and audit runs, providing a trail for the automated health checks.【F:.github/workflows/overnight.yml†L1-L40】【F:docs/overnight/2025-10-31/npm-check-updates.log†L1-L7】
- Despite registry 403s, the logs are useful diagnostics. Prefer keeping them until we decide on a different monitoring strategy.
- Recommendation: Keep.

## Follow-up suggestions

1. Track a task to remove `FORCE_ADMIN_VISIBILITY` once Supabase role checks are reliable so that admin routes hide appropriately in production.
2. Configure npm registry credentials (or swap to `pnpm audit`) for overnight CI to avoid recurring 403 errors before re-enabling audit enforcement.
3. Periodically validate the Thesys C1 model identifier used by the edge function so generated dashboards continue to render.
