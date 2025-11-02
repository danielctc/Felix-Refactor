import type { Session } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { extractTenantIds, type SupabaseSession } from "../tenant-utils";

type SessionOverrides =
  | (Partial<Omit<Session, "user">> & {
      user?: Partial<Session["user"]> & Record<string, unknown>;
    })
  | undefined;

const buildSession = (overrides: SessionOverrides = {}): SupabaseSession => {
  const { user: overrideUser, ...restOverrides } = overrides ?? {};

  const baseUser = {
    id: "user-id",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    email: "user@example.com",
    created_at: new Date().toISOString(),
    role: "authenticated",
  };

  const mergedUser = {
    ...baseUser,
    ...(overrideUser ?? {}),
  } as Session["user"] & Record<string, unknown>;

  const session = {
    expires_at: null,
    expires_in: null,
    provider_token: null,
    provider_refresh_token: null,
    token_type: "bearer",
    access_token: "token",
    refresh_token: "refresh",
    user: mergedUser,
    ...restOverrides,
  };

  return session as unknown as Session;
};

describe("extractTenantIds", () => {
  it("returns an empty array when no session is provided", () => {
    expect(extractTenantIds(null)).toEqual([]);
    expect(extractTenantIds(undefined)).toEqual([]);
  });

  it("collects unique tenant ids from multiple sources", () => {
    const session = buildSession({
      user: {
        tenant_id: "tenant-from-user",
        tenants: ["tenant-array", "tenant-from-user"],
        app_metadata: {
          tenant_id: "tenant-from-app",
          tenants: ["tenant-array", "  tenant-trim  "],
        },
        user_metadata: {
          tenants: ["tenant-array", "tenant-from-user-metadata"],
        },
      },
    });

    expect(extractTenantIds(session)).toEqual([
      "tenant-from-user",
      "tenant-array",
      "tenant-from-app",
      "tenant-trim",
      "tenant-from-user-metadata",
    ]);
  });

  it("ignores empty and non-string tenant values", () => {
    const session = buildSession({
      user: {
        tenant_id: "  ",
        tenants: ["", null, "tenant-a"] as unknown as string[],
        app_metadata: {
          tenant_id: 123,
          tenants: ["tenant-a", undefined],
        },
        user_metadata: {
          tenant_id: "tenant-b",
          tenants: [["nested"]],
        },
      },
    });

    expect(extractTenantIds(session)).toEqual(["tenant-a", "tenant-b"]);
  });
});
