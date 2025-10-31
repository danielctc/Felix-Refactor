import { expect, test } from "@playwright/test";
import type { Route } from "@playwright/test";

type Deferred = {
  promise: Promise<void>;
  resolve: () => void;
};

const DEFAULT_SUPABASE_URL = "https://awltjnhkkqamuvhommxk.supabase.co";
const DEFAULT_SUPABASE_PROJECT = "awltjnhkkqamuvhommxk";

function createDeferred(): Deferred {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

test.describe("dashboard smoke", () => {
  const supabaseUrl = process.env.PLAYWRIGHT_SUPABASE_URL ?? DEFAULT_SUPABASE_URL;
  const supabaseProject =
    process.env.PLAYWRIGHT_SUPABASE_PROJECT ?? DEFAULT_SUPABASE_PROJECT;
  const storageKey = `sb-${supabaseProject}-auth-token`;

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ({ key }) => {
        const fakeSession = {
          currentSession: {
            access_token: "access-token",
            token_type: "bearer",
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            refresh_token: "refresh-token",
            user: {
              id: "11111111-1111-4111-8111-111111111111",
              email: "qa.user@example.com",
              aud: "authenticated",
            },
          },
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          currentUser: {
            id: "11111111-1111-4111-8111-111111111111",
            email: "qa.user@example.com",
            aud: "authenticated",
          },
        };

        window.localStorage.setItem(key, JSON.stringify(fakeSession));

        class InstantResizeObserver {
          private callback: ResizeObserverCallback;

          constructor(callback: ResizeObserverCallback) {
            this.callback = callback;
          }

          observe(target: Element) {
            this.callback(
              [
                {
                  target,
                  contentRect: target.getBoundingClientRect(),
                } as ResizeObserverEntry,
              ],
              this as unknown as ResizeObserver,
            );
          }

          unobserve() {}
          disconnect() {}
        }

        (window as unknown as { ResizeObserver: typeof InstantResizeObserver }).ResizeObserver =
          InstantResizeObserver;

        const fixedDateString = "1 January 2024, 12:00:00";
        Object.defineProperty(Date.prototype, "toLocaleString", {
          configurable: true,
          writable: false,
          value() {
            return fixedDateString;
          },
        });
      },
      { key: storageKey },
    );
  });

  test("renders dashboard data and handles refresh failures", async ({ page }) => {
    const jsonHeaders = { "content-type": "application/json" };
    const initialFetchGate = createDeferred();

    const dashboardRecord = {
      slug: "sample",
      tenant_id: null,
      c1_response: {
        title: "Sample Observability Dashboard",
        summary:
          "A curated snapshot of the Sample tenant including sentiment, costs, and recommended partners.",
        sentiment: { score: 0.76 },
      },
      hash: "mock-hash",
      prompt_version: "v1",
      prompt_sha256: "mock-sha",
      updated_at: null,
      created_at: "2024-01-01T12:00:00.000Z",
      is_stale: false,
    };

    const dashboardHandlers = [
      async (route: Route) => {
        await initialFetchGate.promise;
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify(dashboardRecord),
        });
      },
      async (route: Route) => {
        await route.fulfill({
          status: 404,
          headers: jsonHeaders,
          body: JSON.stringify({ message: "Report missing" }),
        });
      },
    ];

    await page.route(`${supabaseUrl}/rest/v1/dashboard**`, async (route, request) => {
      const url = new URL(request.url());
      if (!url.searchParams.get("slug")) {
        await route.fulfill({ status: 400, headers: jsonHeaders, body: "{}" });
        return;
      }

      const handler = dashboardHandlers.shift();
      if (handler) {
        await handler(route);
        return;
      }

      await route.fulfill({ status: 404, headers: jsonHeaders, body: "{}" });
    });

    await page.route(`${supabaseUrl}/rest/v1/rpc/has_role`, async (route) => {
      await route.fulfill({ status: 200, headers: jsonHeaders, body: "false" });
    });

    await page.route(`${supabaseUrl}/functions/v1/build`, async (route) => {
      await route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({ status: "accepted" }),
      });
    });

    await page.route(`${supabaseUrl}/auth/v1/**`, async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/token")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify({
            access_token: "access-token",
            token_type: "bearer",
            expires_in: 3600,
            refresh_token: "refresh-token",
            user: {
              id: "11111111-1111-4111-8111-111111111111",
              email: "qa.user@example.com",
            },
          }),
        });
        return;
      }

      if (url.pathname.endsWith("/user")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify({
            id: "11111111-1111-4111-8111-111111111111",
            email: "qa.user@example.com",
          }),
        });
        return;
      }

      await route.fulfill({ status: 200, headers: jsonHeaders, body: "{}" });
    });

    await page.goto("/d/sample");

    await expect(page.getByText(/Loading report data/i)).toBeVisible();
    await expect(page).toHaveScreenshot("dashboard-loading.png", {
      animations: "disabled",
    });

    initialFetchGate.resolve();

    await expect(page.getByText("Sample Observability Dashboard")).toBeVisible();
    await expect(page.getByText(/Sentiment Score: 0.76/)).toBeVisible();

    const refreshButton = page.getByRole("button", { name: /Refresh report/i });
    await expect(refreshButton).toBeEnabled();

    await expect(page).toHaveScreenshot("dashboard-data.png", {
      animations: "disabled",
    });

    await refreshButton.click();
    await expect(refreshButton).toBeDisabled();

    await expect(page.getByText(/Unable to load report/i)).toBeVisible();
    await expect(page.getByText(/Report missing/i)).toBeVisible();

    await expect(page).toHaveScreenshot("dashboard-error.png", {
      animations: "disabled",
    });

    await expect(refreshButton).toBeEnabled();
  });
});
