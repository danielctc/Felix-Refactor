import { expect, test } from "@playwright/test";

const DEFAULT_SUPABASE_URL = "https://awltjnhkkqamuvhommxk.supabase.co";
const DEFAULT_SUPABASE_PROJECT = "awltjnhkkqamuvhommxk";

const jsonHeaders = { "content-type": "application/json" };

test.describe("admin settings", () => {
  const supabaseUrl = process.env.PLAYWRIGHT_SUPABASE_URL ?? DEFAULT_SUPABASE_URL;
  const supabaseProject = process.env.PLAYWRIGHT_SUPABASE_PROJECT ?? DEFAULT_SUPABASE_PROJECT;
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
              email: "qa.admin@example.com",
              aud: "authenticated",
            },
          },
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          currentUser: {
            id: "11111111-1111-4111-8111-111111111111",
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

        (window as unknown as { ResizeObserver: typeof InstantResizeObserver }).ResizeObserver = InstantResizeObserver;
      },
      { key: storageKey },
    );
  });

  test("syncs prompt version and control frame template updates", async ({ page }) => {
    const appSettingsRecord = {
      id: "settings-id",
      login_url: "/auth",
      hero_image_url: "https://example.com/hero.png",
      hero_image_alt: "Hero image",
      default_prompt_version: "2",
      default_control_frame_template_id: "template-b",
      updated_at: "2024-01-01T12:00:00Z",
      created_at: "2023-12-31T12:00:00Z",
    };

    const promptRows = [
      {
        id: "prompt-a",
        version: 1,
        scope: "global",
        type: null,
        content: "Prompt version 1",
        created_at: "2024-01-01T00:00:00Z",
      },
      {
        id: "prompt-b",
        version: 2,
        scope: "global",
        type: null,
        content: "Prompt version 2",
        created_at: "2024-02-01T00:00:00Z",
      },
    ];

    const templateRows = [
      {
        id: "template-a",
        name: "Baseline",
        description: "Default layout",
        version: "1.0.0",
        content: "{\n  \"blocks\": []\n}",
        is_active: true,
        created_at: "2024-01-10T10:00:00Z",
        updated_at: "2024-01-12T10:00:00Z",
      },
      {
        id: "template-b",
        name: "Extended",
        description: "Adds partner appendix",
        version: "1.1.0",
        content: "{\n  \"blocks\": [\n    {\n      \"id\": \"hero\"\n    }\n  ]\n}",
        is_active: true,
        created_at: "2024-01-15T10:00:00Z",
        updated_at: "2024-01-20T10:00:00Z",
      },
    ];

    const capturedSettingsUpdates: Array<Record<string, unknown>> = [];
    const capturedTemplateUpdates: Array<Record<string, unknown>> = [];

    await page.route(`${supabaseUrl}/rest/v1/user_profiles**`, async (route) => {
      await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([{ status: "active" }]) });
    });

    await page.route(`${supabaseUrl}/rest/v1/user_roles**`, async (route) => {
      await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([{ role: "admin" }]) });
    });

    await page.route(`${supabaseUrl}/rest/v1/app_settings**`, async (route) => {
      const request = route.request();
      if (request.method() === "GET") {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([appSettingsRecord]) });
        return;
      }

      if (request.method() === "PATCH") {
        const body = JSON.parse(request.postData() ?? "{}");
        capturedSettingsUpdates.push(body);
        const updated = { ...appSettingsRecord, ...body, updated_at: new Date().toISOString() };
        Object.assign(appSettingsRecord, updated);
        await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify([updated]) });
        return;
      }

      await route.fulfill({ status: 400, headers: jsonHeaders, body: JSON.stringify({ error: "unsupported" }) });
    });

    await page.route(`${supabaseUrl}/rest/v1/prompt**`, async (route) => {
      await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify(promptRows) });
    });

    await page.route(`${supabaseUrl}/rest/v1/control_frame_templates**`, async (route) => {
      const request = route.request();
      if (request.method() === "GET") {
        await route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify(templateRows) });
        return;
      }

      if (request.method() === "PATCH") {
        const body = JSON.parse(request.postData() ?? "{}");
        const url = new URL(request.url());
        const idFilter = url.searchParams.get("id") ?? "";
        const templateId = idFilter.replace(/^eq\.?/, "") || undefined;
        const patchPayload = templateId ? { id: templateId, ...body } : body;
        capturedTemplateUpdates.push(patchPayload);

        const templateIndex = templateId
          ? templateRows.findIndex((row) => row.id === templateId)
          : -1;

        const baseRecord = templateIndex >= 0
          ? templateRows[templateIndex]
          : {
              id: templateId ?? "",
              name: "",
              description: null,
              version: "",
              content: "",
              is_active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

        const updatedRecord = {
          ...baseRecord,
          ...body,
          id: templateId ?? baseRecord.id,
          updated_at: new Date().toISOString(),
        };

        if (templateIndex >= 0) {
          templateRows[templateIndex] = updatedRecord;
        }

        await route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify([updatedRecord]),
        });
        return;
      }

      await route.fulfill({ status: 400, headers: jsonHeaders, body: JSON.stringify({ error: "unsupported" }) });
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
            id: "11111111-1111-4111-8111-111111111111",
            email: "qa.admin@example.com",
          }),
        });
        return;
      }

      await route.fulfill({ status: 200, headers: jsonHeaders, body: "{}" });
    });

    await page.goto("/admin/settings");

    await expect(page.getByRole("heading", { name: "Configuration" })).toBeVisible();

    const promptTrigger = page.getByRole("combobox", { name: "Default prompt version" });
    await expect(promptTrigger).toHaveText(/Version 2/i);

    await promptTrigger.click();
    await page.getByRole("option", { name: /Version 1/i }).click();

    await expect.poll(() => capturedSettingsUpdates.length).toBe(1);
    expect(capturedSettingsUpdates[0]).toEqual({ default_prompt_version: "1" });

    await expect(promptTrigger).toHaveText(/Version 1/i);

    const newDefaultButton = page.getByRole("button", { name: "Set as default" }).first();
    await newDefaultButton.click();

    await expect.poll(() => capturedSettingsUpdates.length).toBe(2);
    expect(capturedSettingsUpdates[1]).toEqual({ default_control_frame_template_id: "template-a" });

    const defaultBadge = page.getByText(/Default/i).first();
    await expect(defaultBadge).toBeVisible();

    const previewButton = page.getByRole("button", { name: /Preview/i }).first();
    await previewButton.click();
    await expect(page.getByRole("dialog", { name: "Baseline" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Baseline" }).locator("pre")).toContainText("\"blocks\"");
    await page.getByRole("button", { name: "Close" }).click();

    const editButton = page.getByRole("button", { name: /Edit/i }).first();
    await editButton.click();

    const descriptionInput = page.getByLabel("Description");
    await descriptionInput.fill("Updated layout description");
    const contentTextarea = page.getByLabel("Content");
    await contentTextarea.fill("{\n  \"blocks\": [{ \"id\": \"hero\" }]\n}");
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect.poll(() => capturedTemplateUpdates.length).toBe(1);
    expect(capturedTemplateUpdates[0]).toMatchObject({
      description: "Updated layout description",
      content: "{\n  \"blocks\": [{ \"id\": \"hero\" }]\n}",
    });

    await expect(page.getByText("Updated layout description")).toBeVisible();
  });
});
