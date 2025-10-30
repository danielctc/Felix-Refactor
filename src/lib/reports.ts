import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type ReportRow = Tables<"report">;
export type DashboardRow = Tables<"dashboard">;
export type AnalyticsEventRow = Tables<"analytics_event">;

export async function fetchRecentReports(tenantId?: string, limit = 10) {
  let query = supabase
    .from("report")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (tenantId) {
    query = query.eq("tenant_id", tenantId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function fetchDashboardBySlug(slug: string) {
  const { data, error } = await supabase
    .from("dashboard")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createReport(payload: TablesInsert<"report">) {
  const { data, error } = await supabase
    .from("report")
    .insert(payload)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function logAnalyticsEvent(payload: TablesInsert<"analytics_event">) {
  const { error } = await supabase.from("analytics_event").insert(payload);
  if (error) throw error;
}
