import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type ReportExportStatus = "idle" | "pending" | "success" | "error";

export type DashboardExportRecord = {
  slug: string;
  status: ReportExportStatus;
  requestedAt: string;
  dashboardUpdatedAt: string | null;
  signedUrl?: string;
  signedUrlExpiresAt?: string;
  storagePath?: string;
  bucket?: string;
  errorMessage?: string | null;
};

const REPORT_EXPORT_EXPIRY_BUFFER_MS = 30 * 1000;

const reportExportCache = new Map<string, DashboardExportRecord>();
const reportExportListeners = new Map<string, Set<() => void>>();

function notifyReportExportListeners(slug: string) {
  const listeners = reportExportListeners.get(slug);
  if (!listeners) return;

  for (const listener of listeners) {
    listener();
  }
}

function setReportExport(slug: string, record: DashboardExportRecord) {
  reportExportCache.set(slug, record);
  notifyReportExportListeners(slug);
}

function ensureListenerSet(slug: string) {
  if (!reportExportListeners.has(slug)) {
    reportExportListeners.set(slug, new Set());
  }
}

export function subscribeToReportExport(slug: string, listener: () => void) {
  ensureListenerSet(slug);
  const listeners = reportExportListeners.get(slug)!;
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      reportExportListeners.delete(slug);
    }
  };
}

export function getReportExport(slug: string | undefined) {
  if (!slug) return undefined;
  return reportExportCache.get(slug);
}

function isSignedUrlFresh(record: DashboardExportRecord, dashboardUpdatedAt: string | null) {
  if (record.status !== "success") return false;
  if (record.dashboardUpdatedAt !== (dashboardUpdatedAt ?? null)) {
    return false;
  }

  if (!record.signedUrl || !record.signedUrlExpiresAt) {
    return false;
  }

  const expiresAt = new Date(record.signedUrlExpiresAt).getTime();
  if (Number.isNaN(expiresAt)) return false;

  return expiresAt - REPORT_EXPORT_EXPIRY_BUFFER_MS > Date.now();
}

export async function exportDashboardPdf({
  slug,
  dashboardUpdatedAt = null,
  force = false,
}: {
  slug: string;
  dashboardUpdatedAt?: string | null;
  force?: boolean;
}) {
  const normalizedUpdatedAt = dashboardUpdatedAt ?? null;
  const existing = reportExportCache.get(slug);

  if (!force && existing && isSignedUrlFresh(existing, normalizedUpdatedAt)) {
    return existing;
  }

  const requestTime = new Date().toISOString();
  setReportExport(slug, {
    slug,
    status: "pending",
    requestedAt: requestTime,
    dashboardUpdatedAt: normalizedUpdatedAt,
    errorMessage: null,
  });

  try {
    const { data, error } = await supabase.functions.invoke("export-pdf", {
      body: { slug },
    });

    if (error) {
      throw error;
    }

    if (!data || typeof data !== "object") {
      throw new Error("The export function returned an unexpected response");
    }

    const {
      signed_url: signedUrl,
      expires_at: expiresAt,
      storage_path: storagePath,
      bucket,
    } = data as {
      signed_url?: string;
      expires_at?: string;
      storage_path?: string;
      bucket?: string;
    };

    if (!signedUrl || !expiresAt) {
      throw new Error("The export function did not return a signed URL");
    }

    const record: DashboardExportRecord = {
      slug,
      status: "success",
      requestedAt: requestTime,
      dashboardUpdatedAt: normalizedUpdatedAt,
      signedUrl,
      signedUrlExpiresAt: expiresAt,
      storagePath,
      bucket,
      errorMessage: null,
    };

    setReportExport(slug, record);
    return record;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to export report";
    const errorRecord: DashboardExportRecord = {
      slug,
      status: "error",
      requestedAt: requestTime,
      dashboardUpdatedAt: normalizedUpdatedAt,
      errorMessage: message,
    };

    setReportExport(slug, errorRecord);
    throw err;
  }
}

export function clearReportExport(slug: string) {
  reportExportCache.delete(slug);
  notifyReportExportListeners(slug);
}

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
  // First try the dashboard table
  const { data: dashboardData, error: dashboardError } = await supabase
    .from("dashboard")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (dashboardError) throw dashboardError;
  
  // If found in dashboard table, return it
  if (dashboardData) {
    return dashboardData;
  }
  
  // Fallback: check the report table and convert to dashboard-like format
  const { data: reportData, error: reportError } = await supabase
    .from("report")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
    
  if (reportError) throw reportError;
  
  // If report exists, convert it to dashboard-compatible format
  if (reportData) {
    return {
      slug: reportData.slug,
      hash: reportData.id,
      c1_response: reportData.content,
      created_at: reportData.created_at,
      updated_at: reportData.updated_at,
      owner_id: reportData.user_id,
      is_confidential: reportData.is_confidential,
      is_stale: false,
      processing_status: reportData.status === 'published' ? 'completed' : reportData.status,
      processing_error: reportData.error_message,
      // Preserve report metadata
      _source: 'report' as const,
      _report_id: reportData.id,
      _report_type: reportData.report_type,
    };
  }
  
  return null;
}

export async function createReport(payload: TablesInsert<"report">) {
  const { data, error } = await supabase
    .from("report")
    .upsert(payload, { onConflict: "slug" })
    .select()
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function logAnalyticsEvent(payload: TablesInsert<"analytics_event">) {
  const { error } = await supabase.from("analytics_event").insert(payload);
  if (error) throw error;
}

export async function fetchReportVersions(reportId: string) {
  const { data, error } = await supabase
    .from("report_versions" as any)
    .select("*")
    .eq("report_id", reportId)
    .order("version_number", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function restoreReportVersion(reportId: string, versionId: string) {
  // Get the version to restore
  const { data: version, error: versionError } = await (supabase as any)
    .from("report_versions")
    .select("*")
    .eq("id", versionId)
    .single();

  if (versionError) throw versionError;
  if (!version) throw new Error("Version not found");

  // Update the report with the version data
  const { error: updateError } = await supabase
    .from("report")
    .update({
      title: version.title,
      content: version.content,
      report_type: version.report_type,
      detail_level: version.detail_level,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (updateError) throw updateError;

  // Also update dashboard table if it exists
  await supabase
    .from("dashboard")
    .update({
      c1_response: version.content,
      updated_at: new Date().toISOString(),
    })
    .eq("slug", version.report_slug);

  return version;
}
