import { useQuery } from "@tanstack/react-query";
import { getSupabaseClient } from "@/lib/supabase-safe";
import type { Tables } from "@/integrations/supabase/types";
import { extractTenantIds } from "./tenant-utils";

type BaseReportRow = Tables<"report">;

export type ReportRow = BaseReportRow & {
  subject?: string | null;
  status?: string | null;
  summary?: string | null;
  content?: Record<string, unknown> | null;
  prompt_version?: number | null;
  prompt_sha256?: string | null;
  updated_at?: string | null;
  type?: string | null;
  report_type?: string | null;
  featured_type?: string | null;
};

const fetchReports = async () => {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const tenantIds = extractTenantIds(session);

  let query = supabase
    .from("report")
    .select("*")
    .order("is_sticky", { ascending: false, nullsFirst: false })
    .order("sticky_order", { ascending: true, nullsFirst: false })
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
    staleTime: 0, // Force fresh data to get new featured_type column
  });
