import type { Session } from "@supabase/supabase-js";

export type SupabaseSession = Session | null | undefined;

export const extractTenantIds = (session: SupabaseSession) => {
  if (!session?.user) {
    return [] as string[];
  }

  const tenantIds = new Set<string>();

  const addTenantValue = (value: unknown) => {
    if (typeof value === "string" && value.trim().length > 0) {
      tenantIds.add(value);
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((entry) => {
        if (typeof entry === "string" && entry.trim().length > 0) {
          tenantIds.add(entry);
        }
      });
    }
  };

  const userRecord = session.user as unknown as Record<string, unknown>;
  addTenantValue(userRecord["tenant_id"]);
  addTenantValue(userRecord["tenants"]);

  const appMetadata = session.user.app_metadata as
    | Record<string, unknown>
    | undefined;
  addTenantValue(appMetadata?.tenant_id);
  addTenantValue(appMetadata?.tenants);

  const userMetadata = session.user.user_metadata as
    | Record<string, unknown>
    | undefined;
  addTenantValue(userMetadata?.tenant_id);
  addTenantValue(userMetadata?.tenants);

  return Array.from(tenantIds);
};
