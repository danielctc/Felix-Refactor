import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { ReportRow } from "./hooks";
import { useReportAudit } from "./useReportAudit";

const REPORTS_QUERY_KEY = ["reports"] as const;

const trackReportEvent = async (
  event: string,
  report: ReportRow,
  meta: Record<string, unknown> = {},
) => {
  try {
    const { error } = await supabase.functions.invoke("track", {
      body: {
        event,
        report_slug: report.slug,
        route: "/reports",
        tenant_id: report.tenant_id ?? undefined,
        meta,
      },
    });

    if (error) {
      console.warn("Analytics tracking failed:", error);
    }
  } catch (err) {
    console.warn("Analytics tracking error:", err);
  }
};

export const useReportActions = () => {
  const queryClient = useQueryClient();
  const [pendingReportIds, setPendingReportIds] = useState<Set<string>>(new Set());
  const { logDeleted } = useReportAudit();

  // Check if user is admin to enable/disable export PDF
  const { data: userRoles } = useQuery({
    queryKey: ["user-roles"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      return data?.map(r => r.role) || [];
    },
  });

  const isAdmin = userRoles?.includes("admin");

  const openInCanvasMutation = useMutation({
    mutationFn: async (report: ReportRow) => {
      console.log('Opening report:', report.slug);
      setPendingReportIds(prev => new Set(prev).add(report.id));
      await trackReportEvent("report_opened", report);
      return report;
    },
    onSettled: (report) => {
      if (report) {
        setPendingReportIds(prev => {
          const next = new Set(prev);
          next.delete(report.id);
          return next;
        });
      }
    },
  });

  const emailSummaryMutation = useMutation({
    mutationFn: async (report: ReportRow) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const recipient = session?.user?.email;

      if (!recipient) {
        throw new Error("We couldn't find an email address for your account.");
      }

      const { error } = await supabase.functions.invoke("email-summary", {
        body: {
          slug: report.slug,
          to: recipient,
          tenant_id: report.tenant_id ?? undefined,
          subject: report.subject ?? `Report summary for ${report.slug}`,
        },
      });

      if (error) {
        throw error;
      }

      await trackReportEvent("report_email_requested", report, {
        recipient,
      });

      toast({
        title: "Summary email scheduled",
        description: `We'll send the latest insights for ${report.slug}.`,
      });

      return report;
    },
  });

  const exportPdfMutation = useMutation({
    mutationFn: async (report: ReportRow & { content?: any }) => {
      // Get user info for PDF header
      const { data: { user } } = await supabase.auth.getUser();
      const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
      const userEmail = user?.email || '';

      // Dynamic import to avoid loading these libraries until needed
      const { exportPageToPdfV2 } = await import('@/lib/pdf-export-v2');
      const { generatePdfFilename } = await import('@/lib/pdf-export');
      
      const filename = generatePdfFilename(report.slug, report.title || undefined);
      
      toast({
        title: "Generating PDF...",
        description: "Capturing charts and content. This may take a moment.",
      });

      const result = await exportPageToPdfV2({
        filename,
        elementSelector: 'main',
        userName,
        userEmail,
        reportData: report.content, // Pass report JSON for data-driven extraction
      });

      await trackReportEvent("report_export_requested", report, {
        filename: result.filename,
        method: 'client-side-v2-data-driven',
      });

      toast({
        title: "PDF downloaded",
        description: `${result.filename} has been saved to your downloads.`,
      });

      return report;
    },
  });

  const deleteReportMutation = useMutation({
    mutationFn: async (report: ReportRow) => {
      // Log deletion to audit trail before deleting
      await logDeleted(report.id, report.slug);

      const { error } = await supabase.from("report").delete().eq("id", report.id);

      if (error) {
        throw error;
      }

      await trackReportEvent("report_deleted", report);

      toast({
        title: "Report deleted",
        description: `${report.slug} was removed from the cache.`,
      });

      return report;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY });
    },
  });

  return {
    openInCanvas: openInCanvasMutation.mutateAsync,
    emailSummary: emailSummaryMutation.mutateAsync,
    exportPdf: exportPdfMutation.mutateAsync,
    deleteReport: deleteReportMutation.mutateAsync,
    isOpeningReport: (reportId: string) => pendingReportIds.has(reportId),
    isEmailing: emailSummaryMutation.isPending,
    isExporting: exportPdfMutation.isPending,
    isDeleting: deleteReportMutation.isPending,
    canExportPdf: isAdmin, // Only admins can export PDF (beta feature)
  };
};
