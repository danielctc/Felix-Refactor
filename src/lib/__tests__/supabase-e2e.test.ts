import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const shouldRunE2E = process.env.RUN_SUPABASE_E2E === "true";

if (!shouldRunE2E) {
  describe.skip("supabase REST e2e", () => {
    it("is skipped because RUN_SUPABASE_E2E is not true", () => {});
  });
} else {
  describe("supabase REST e2e", () => {
    const url =
      process.env.SUPABASE_TEST_URL || process.env.VITE_SUPABASE_URL || "";
    const anonKey =
      process.env.SUPABASE_TEST_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      "";

    if (!url || !anonKey) {
      throw new Error(
        "Supabase credentials are required when RUN_SUPABASE_E2E=true",
      );
    }

    const client = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    beforeAll(() => {
      vi.useRealTimers();
    });

    afterAll(() => {
      vi.useRealTimers();
    });

    it("returns seeded reports", async () => {
      const { data, error } = await client
        .from("report")
        .select("slug, tenant_id")
        .order("created_at", { ascending: false });

      expect(error).toBeNull();
      expect(data).toBeTruthy();
      expect(data?.some((row) => row.slug === "seeded-report"))
        .toBe(true);
    });

    it("returns seeded dashboard by slug", async () => {
      const { data, error } = await client
        .from("dashboard")
        .select("slug, tenant_id")
        .eq("slug", "seeded-dashboard")
        .maybeSingle();

      expect(error).toBeNull();
      expect(data).toBeTruthy();
      expect(data?.tenant_id).toBe("11111111-1111-1111-1111-111111111111");
    });
  });
}
