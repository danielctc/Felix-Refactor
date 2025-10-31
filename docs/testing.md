# Testing Guidance

This project now ships both unit coverage (Vitest) and end-to-end smoke checks (Playwright).

## Playwright setup

Playwright is listed under `devDependencies` so `npm ci` / `npm install` will make the CLI available. After installing
packages locally, download the browser binaries:

```sh
npx playwright install
```

The default Playwright configuration lives in `playwright.config.ts`. It boots the Vite dev server on port `4173` and runs
all end-to-end tests from the `e2e/` directory in parallel.

### Environment variables

The Playwright test harness accepts a few environment overrides so you can point the browser to different backends:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PLAYWRIGHT_BASE_URL` | `http://127.0.0.1:4173` | Overrides the address used for navigation in tests. |
| `PLAYWRIGHT_PORT` | `4173` | Changes the port used when Playwright starts the Vite dev server. |
| `PLAYWRIGHT_SUPABASE_URL` | `https://awltjnhkkqamuvhommxk.supabase.co` | Controls the origin intercepted for Supabase REST/RPC routes. |
| `PLAYWRIGHT_SUPABASE_PROJECT` | `awltjnhkkqamuvhommxk` | Updates the derived storage key that seeds Supabase auth state. |

When these variables are not provided, the defaults match the `.env` checked into the repository so local and CI runs
behave consistently.

### Mocked Supabase interactions

The smoke test under `e2e/dashboard.spec.ts` relies on Playwright's `page.route` API to simulate Supabase behaviour. The
mock layer does the following:

- Seeds the Supabase auth storage key (`sb-<project>-auth-token`) before the app loads so protected pages never redirect
  to `/auth`.
- Stubs out `ResizeObserver` and `Date.prototype.toLocaleString` to create deterministic snapshots.
- Intercepts `/rest/v1/dashboard` queries with a two-step queue: the first call returns fixture data after a manual gate to
  capture the loading state, and the second call returns a `404` to exercise the error alert.
- Responds to supporting calls (`/rest/v1/rpc/has_role`, `/functions/v1/build`, `/auth/v1/*`) with lightweight JSON payloads
  so UI elements like the refresh button and sidebar resolve without real Supabase traffic.

If you introduce additional Supabase reads/writes in the dashboard flow, update these mocked handlers to keep the smoke test
stable.

## Running tests locally

```sh
npm run test            # Vitest unit suite
npx playwright test     # End-to-end suite with visual assertions
```

The Playwright run produces both line and HTML reporters. The HTML output lands in `playwright-report/` by default and is
archived in CI under `artifacts/overnight/playwright-report` for the overnight workflow.
