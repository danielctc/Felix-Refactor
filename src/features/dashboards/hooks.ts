import { useContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { DashboardAuthContext } from "@/components/DashboardLayout";

export type DashboardRecord = Tables<"dashboard">;

interface UseUserDashboardsOptions {
  limit?: number;
  enabled?: boolean;
}

async function fetchUserDashboards(
  userId: string,
  tenantIds: readonly string[],
  limit?: number,
): Promise<DashboardRecord[]> {
  let query = supabase
    .from("dashboard")
    .select("*")
    .order("updated_at", { ascending: false });

  if (typeof limit === "number") {
    query = query.limit(limit);
  }

  const filters = [
    `owner_id.eq.${userId}`,
    ...tenantIds.map((tenantId) => `tenant_id.eq.${tenantId}`),
  ];

  if (filters.length > 0) {
    query = query.or(filters.join(","));
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as DashboardRecord[];
  const seenSlugs = new Set<string>();

  return rows.filter((row) => {
    if (seenSlugs.has(row.slug)) {
      return false;
    }

    seenSlugs.add(row.slug);
    return true;
  });
}

export function useUserDashboards(options: UseUserDashboardsOptions = {}) {
  const context = useContext(DashboardAuthContext);
  const { limit, enabled = true } = options;

  const user = context?.user ?? null;
  const tenantIds = context?.tenantIds ?? [];
  
  const tenantKey = useMemo(() => tenantIds.slice().sort().join("|"), [tenantIds]);

  return useQuery<DashboardRecord[]>({
    queryKey: ["user-dashboards", user?.id, tenantKey, limit],
    enabled: Boolean(user?.id) && enabled && Boolean(context),
    queryFn: async () => {
      if (!user?.id) {
        return [];
      }

      return fetchUserDashboards(user.id, tenantIds, limit);
    },
    staleTime: 1000 * 30,
  });
}
