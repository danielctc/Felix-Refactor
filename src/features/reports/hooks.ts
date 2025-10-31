import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ReportRow = Tables<"report">;

type SupabaseSession = Awaited<
  ReturnType<typeof supabase.auth.getSession>
>["data"]["session"];

const extractTenantIds = (session: SupabaseSession) => {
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

const fetchReports = async () => {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const tenantIds = extractTenantIds(session);

  let query = supabase
    .from("report")
    .select("*")
    .order("created_at", { ascending: false });

  if (tenantIds.length > 0) {
    const orFilters = [
      ...tenantIds.map((tenantId) => `tenant_id.eq.${tenantId}`),
      "tenant_id.is.null",
    ].join(",");

    query = query.or(orFilters);
  } else {
    query = query.is("tenant_id", null);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as ReportRow[];
};

export const useReports = () =>
  useQuery<ReportRow[], Error>({
    queryKey: ["reports"],
    queryFn: fetchReports,
    staleTime: 1000 * 60,
  });
