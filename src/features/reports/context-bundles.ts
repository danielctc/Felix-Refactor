import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { extractTenantIds } from "./tenant-utils";

export type ContextBundleRow = Tables<"report_context_bundle">;
export type ContextBundleInsert = TablesInsert<"report_context_bundle">;
export type ContextBundleUpdate = TablesUpdate<"report_context_bundle">;

const CONTEXT_BUNDLES_QUERY_KEY = ["report-context-bundles"] as const;

const fetchContextBundles = async (): Promise<ContextBundleRow[]> => {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const tenantIds = extractTenantIds(session);

  let query = supabase
    .from("report_context_bundle")
    .select("*")
    .order("updated_at", { ascending: false })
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

  return (data ?? []) as ContextBundleRow[];
};

export const useContextBundles = () =>
  useQuery({
    queryKey: CONTEXT_BUNDLES_QUERY_KEY,
    queryFn: fetchContextBundles,
    staleTime: 1000 * 60,
  });

const insertContextBundle = async (payload: ContextBundleInsert) => {
  const { data, error } = await supabase
    .from("report_context_bundle")
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as ContextBundleRow;
};

const updateContextBundle = async ({ id, ...rest }: ContextBundleUpdate & { id: string }) => {
  const { data, error } = await supabase
    .from("report_context_bundle")
    .update(rest)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as ContextBundleRow;
};

const removeContextBundle = async (id: string) => {
  const { error } = await supabase
    .from("report_context_bundle")
    .delete()
    .eq("id", id);

  if (error) {
    throw error;
  }
};

export const useCreateContextBundle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: insertContextBundle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTEXT_BUNDLES_QUERY_KEY });
    },
  });
};

export const useUpdateContextBundle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateContextBundle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTEXT_BUNDLES_QUERY_KEY });
    },
  });
};

export const useDeleteContextBundle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeContextBundle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTEXT_BUNDLES_QUERY_KEY });
    },
  });
};
