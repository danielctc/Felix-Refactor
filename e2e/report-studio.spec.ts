import { expect, test } from "@playwright/test";

const DEFAULT_SUPABASE_URL = "https://awltjnhkkqamuvhommxk.supabase.co";
const DEFAULT_SUPABASE_PROJECT = "awltjnhkkqamuvhommxk";

const sampleSlug = "observability-control-drill";

const sampleC1Response = {
  title: "Observability Control Drill",
  type: "comparison",
  as_of: "2025-02-01T00:00:00.000Z",
  hero: {
    heading: "Observability stack readiness",
    summary: "Balanced, UK-hosted controls ready for executive demo with guardrails in place.",
    metric: { label: "Confidence", value: "High" },
    image_url: "https://cdn.example.com/hero.png",
  },
  cta: {
    heading: "Rehearse the observability playbook walk-through",
    subheading: "Use the Canvas login to practice the scripted executive readout with telemetry overlays.",
    button_label: "Open Canvas",
    button_url: "https://canvas.example.com/login",
  },
  kpis: {
    items: [
      { label: "MTTD", value: "9m", trend: "improving" },
      { label: "Alert fidelity", value: "94%", trend: "steady" },
      { label: "Coverage", value: "3 platforms", trend: "improving" },
    ],
  },
  learn: {
    summary: "The curated control frame excels at correlated tracing with minimal tuning and aligns with UK residency demands.",
    highlights: ["Federated tracing shipped", "Teams like the post-mortem workflow"],
  },
  adoption_and_demand: {
    summary: "Internal teams requesting broader rollout to customer-facing workloads by Q3.",
  },
  risk_and_remedy: {
    summary: "Ensure managed Grafana tenancy keeps pace with collector growth to avoid throttling.",
  },
  deployments: {
    summary: "Pilot on 12 services with blue/green control plane and 48 hour rollback window.",
  },
  value_levers: {
    summary: "Largest uplift from unified log + trace workflows freeing 8 analyst hours weekly.",
  },
  costs: {
    currency: "£",
    breakdown: [
      { label: "Licensing", value: 18250 },
      { label: "Enablement", value: 6400 },
      { label: "Landing zone", value: 5200 },
    ],
  },
  skills: {
    radar: {
      axes: [
        { label: "Instrumentation", score: 82 },
        { label: "Correlation", score: 76 },
        { label: "Incident playbooks", score: 69 },
        { label: "Automation", score: 74 },
        { label: "FinOps", score: 61 },
      ],
    },
    summary: "Upskill service owners on alert routing and tune automation hand-offs.",
  },
  sentiment: {
    summary: "Reddit users cite fast correlated traces but warn about noisy defaults if filters ignored.",
    reddit: {
      positive: [
        {
          quote: "This control frame let us trace an outage in minutes compared to hours before.",
          permalink: "https://reddit.com/r/observability/comments/abc123",
          author: "ops_data_guy",
          votes: 128,
          source: "reddit",
        },
        {
          quote: "Love the UK data residency story—it keeps the compliance team calm.",
          permalink: "https://reddit.com/r/devops/comments/def456",
          author: "uk_cloud_pro",
          votes: 96,
          source: "reddit",
        },
      ],
      negative: [
        {
          quote: "Default dashboards were noisy until we curated the tool feed.",
          permalink: "https://reddit.com/r/sre/comments/ghi789",
          author: "logjam_sre",
          votes: 44,
          source: "reddit",
        },
        {
          quote: "Collector upgrades can spike CPU if you skip the recommended daemonset flags.",
          permalink: "https://reddit.com/r/kubernetes/comments/jkl012",
          author: "cluster_caretaker",
          votes: 51,
          source: "reddit",
        },
      ],
    },
  },
  tools_and_alternatives: {
    summary: "The curated runbook outperforms baseline tracing playbooks on storytelling while Datadog remains broader but pricier.",
  },
  partners: {
    summary: "Shortlist Canvas Observability Guild, Skyhook Analytics, and Beacon Ops Studio for delivery.",
    items: [
      { name: "Canvas Observability Guild", sponsored: true },
      { name: "Skyhook Analytics", sponsored: false },
      { name: "Beacon Ops Studio", sponsored: false },
    ],
  },
  pilot_or_eval_plan: {
    summary: "Stage a two-week chaos rehearsal with the guided control frame to demo incident response.",
  },
  actions_next_30d: {
    items: [
      "Finalise tool whitelists with governance team",
      "Schedule executive dry-run with demo stack",
      "Publish updated alert taxonomy to engineering leads",
    ],
  },
  links: [
    { label: "Canvas dashboard", url: "https://canvas.example.com/observability" },
    { label: "Pilot checklist", url: "https://wiki.example.com/observability-pilot" },
  ],
  charts: {
    primary: {
      component: "BarChartV2",
      title: "Control frame vs baseline observability readiness",
      theme: {
        palette: ["var(--primary)", "var(--chart-2)", "var(--chart-3)"],
      },
      chartData: {
        data: {
          labels: ["Tracing", "Logging", "Metrics"],
          series: [
            { category: "Control frame", values: [82, 74, 68] },
            { category: "Baseline", values: [64, 58, 61] },
          ],
        },
      },
    },
  },
  sources: [
    {
      id: "reddit-ops-2025",
      title: "Reddit thread — r/observability",
      url: "https://reddit.com/r/observability/comments/abc123",
      type: "reddit",
    },
    {
      id: "canvas-lab-notes",
      title: "Canvas Observability Guild lab notes",
      url: "https://canvas.example.com/labs/observability",
      type: "internal",
    },
  ],
  needs_more_context: [],
  missing_topics: [],
  disclaimer: "Guidance only - Mistakes can be made please always check results.",
  meta: {
    logs: [
      {
        role: "system",
        content: "Loaded universal prompt v1.1 with UK English tone enforcement and chart requirements.",
      },
      {
        role: "control_frame",
        content: "Enrichment control frame coordinating canvas.dashboard + canvas.sentiment tools.",
      },
      {
        role: "tool",
        name: "insights:list_tools",
        output: ["canvas.dashboard", "canvas.sentiment", "canvas.partners"],
      },
    ],
  },
};;

test.describe("report studio test harness", () => {
  const supabaseUrl = process.env.PLAYWRIGHT_SUPABASE_URL ?? DEFAULT_SUPABASE_URL;
  const supabaseProject = process.env.PLAYWRIGHT_SUPABASE_PROJECT ?? DEFAULT_SUPABASE_PROJECT;
  const storageKey = `sb-${supabaseProject}-auth-token`;

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ({ key }) => {
        const fakeSession = {
          currentSession: {
            access_token: "admin-access-token",
            token_type: "bearer",
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            refresh_token: "admin-refresh-token",
            user: {
              id: "22222222-2222-4222-8222-222222222222",
              email: "qa.admin@example.com",
              aud: "authenticated",
            },
          },
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          currentUser: {
            id: "22222222-2222-4222-8222-222222222222",
            email: "qa.admin@example.com",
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
      },
      { key: storageKey },
    );
  });

  test("admin can trigger enrichment regression test run", async ({ page }) => {
    const jsonHeaders = {
      "content-type": "application/json",
      ...{
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
      },
    };

    await page.route(`${supabaseUrl}/rest/v1/**`, async (route, request) => {
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: "" });
        return;
      }

      const url = new URL(request.url());

      if (url.pathname.endsWith("/user_profiles")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify([{ status: "approved" }]),
        });
        return;
      }

      if (url.pathname.endsWith("/user_roles")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify([{ role: "admin" }]),
        });
        return;
      }

      if (url.pathname.endsWith("/report_context_bundle")) {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([]) });
        return;
      }

      if (url.pathname.endsWith("/report_types")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify([
            { id: "comparison", name: "comparison", description: "Compare vendors" },
            { id: "vendor", name: "vendor", description: "Vendor deep dive" },
          ]),
        });
        return;
      }

      if (url.pathname.endsWith("/report")) {
        if (request.method() === "GET") {
          await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([]) });
          return;
        }

        const payload = JSON.parse(request.postData() ?? "{}") as Record<string, unknown>;
        const record = {
          id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          slug: payload.slug ?? sampleSlug,
          title: payload.title ?? sampleC1Response.title,
          content: sampleC1Response,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        await route.fulfill({
          status: 200,
          headers: {
            ...jsonHeaders,
            prefer: "return=representation",
          },
          body: JSON.stringify([record]),
        });
        return;
      }

      if (url.pathname.endsWith("/advertisements")) {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([]) });
        return;
      }

      await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([]) });
    });

    await page.route(`${supabaseUrl}/functions/v1/build`, async (route, request) => {
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: "" });
        return;
      }

      await route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          slug: sampleSlug,
          cached: false,
          prompt_version: 11,
          prompt_sha256: "abc123",
          c1_response: sampleC1Response,
        }),
      });
    });

    await page.route(`${supabaseUrl}/auth/v1/**`, async (route, request) => {
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: "" });
        return;
      }

      const url = new URL(request.url());

      if (url.pathname.endsWith("/token")) {
        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify({
            access_token: "admin-access-token",
            token_type: "bearer",
            expires_in: 3600,
            refresh_token: "admin-refresh-token",
            user: {
              id: "22222222-2222-4222-8222-222222222222",
              email: "qa.admin@example.com",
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
            id: "22222222-2222-4222-8222-222222222222",
            email: "qa.admin@example.com",
          }),
        });
        return;
      }

      await route.fulfill({ status: 200, headers: jsonHeaders, body: "{}" });
    });

    await page.goto("/admin/studio");

    await expect(page.getByRole("heading", { name: /Report Studio/i })).toBeVisible();

    const titleField = page.getByLabel("Report title");
    await titleField.fill("Observability Control Drill");

    const slugField = page.getByLabel("Report slug");
    await expect(slugField).not.toHaveValue("");

    const generateButton = page.getByRole("button", { name: /Generate report/i });
    await expect(generateButton).toBeEnabled();
    await generateButton.click();

    await expect(page.getByText(new RegExp(`Slug\\s+${sampleSlug}`))).toBeVisible();

    const rawResponse = (await page
      .getByTestId("latest-api-response")
      .textContent())?.trim() ?? "";

    expect(rawResponse.length).toBeGreaterThan(0);

    const parsed = JSON.parse(rawResponse);

    const expectedKeys = [
      "title",
      "type",
      "as_of",
      "hero",
      "cta",
      "kpis",
      "learn",
      "adoption_and_demand",
      "risk_and_remedy",
      "deployments",
      "value_levers",
      "costs",
      "skills",
      "sentiment",
      "tools_and_alternatives",
      "partners",
      "pilot_or_eval_plan",
      "actions_next_30d",
      "links",
      "charts",
      "sources",
      "needs_more_context",
      "missing_topics",
      "disclaimer",
      "meta",
    ];

    expect(Object.keys(parsed)).toStrictEqual(expectedKeys);

    const palette = parsed.charts?.primary?.theme?.palette;
    expect(palette).toEqual(["var(--primary)", "var(--chart-2)", "var(--chart-3)"]);

    const redditSentiment = parsed.sentiment?.reddit;
    expect(Array.isArray(redditSentiment?.positive)).toBe(true);
    expect(Array.isArray(redditSentiment?.negative)).toBe(true);
    expect(redditSentiment.positive).toHaveLength(2);
    expect(redditSentiment.negative).toHaveLength(2);

    const allQuotes = [...redditSentiment.positive, ...redditSentiment.negative];
    expect(allQuotes.every((quote) => quote.source === "reddit")).toBe(true);

    const logs = parsed.meta?.logs ?? [];
    expect(logs.some((entry: any) => entry.role === "system")).toBe(true);
    expect(logs.some((entry: any) => entry.role === "control_frame")).toBe(true);
    const toolLog = logs.find((entry: any) => entry.role === "tool" && entry.name === "insights:list_tools");
    expect(toolLog?.output).toEqual(["canvas.dashboard", "canvas.sentiment", "canvas.partners"]);
  });
});
