import { useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { publishDesign } from "@/lib/thesys";
import { useToast } from "@/hooks/use-toast";

export interface ReportContextItem {
  id?: string;
  title?: string | null;
  source_url?: string | null;
  excerpt?: string | null;
  captured_at?: string | null;
  tags?: string[] | null;
  metadata?: Record<string, unknown> | null;
}

export interface BuildReportOptions {
  title: string;
  slug: string;
  subject: string;
  reportType?: string;
  context?: ReportContextItem[];
  systemPrompt?: string;
  comparisonWeights?: Record<string, unknown>;
  sheetOverride?: string;
  sentimentOptions?: Record<string, unknown>;
  brief?: Record<string, unknown>;
  audience?: string;
  goal?: string;
  tone?: string;
  timeframe?: string;
  language?: string;
  comparisonTargets?: string[];
  contextBundleIds?: string[];
}

const extractSummary = (response: unknown): string | null => {
  if (!response || typeof response !== "object") {
    return null;
  }

  const candidate = (response as Record<string, unknown>).summary;
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate.trim();
  }

  const meta = (response as Record<string, unknown>).meta;
  if (meta && typeof meta === "object") {
    const metaSummary = (meta as Record<string, unknown>).summary;
    if (typeof metaSummary === "string" && metaSummary.trim().length > 0) {
      return metaSummary.trim();
    }
  }

  return null;
};

const normalizeContext = (context: ReportContextItem[] | undefined) =>
  context?.map((item) => ({
    id: item.id,
    title: item.title,
    source_url: item.source_url,
    excerpt: item.excerpt,
    captured_at: item.captured_at,
    tags: item.tags,
    metadata: item.metadata,
  }));

export function useReportBuilder() {
  const [isBuilding, setIsBuilding] = useState(false);
  const [reportData, setReportData] = useState<Tables<"report"> | null>(null);
  const { toast } = useToast();

  const buildReport = async (options: BuildReportOptions) => {
    setIsBuilding(true);
    setReportData(null);

    try {
      const slug = options.slug.trim();
      if (!slug) {
        throw new Error("A slug is required before building a report.");
      }

      const result = await publishDesign({
        slug,
        subject: options.subject,
        reportType: options.reportType,
        context: normalizeContext(options.context),
        systemPromptOverride: options.systemPrompt,
        comparisonWeights: options.comparisonWeights,
        sheetOverride: options.sheetOverride,
        sentimentOptions: options.sentimentOptions,
      });

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const summary = extractSummary(result.c1_response);
      const promptVersion =
        typeof result.prompt_version === "number"
          ? result.prompt_version
          : typeof result.prompt_version === "string"
            ? Number.parseInt(result.prompt_version, 10) || null
            : null;

      const payload: TablesInsert<"report"> = {
        slug,
        title: options.title,
        content: (result.c1_response as Record<string, unknown>) ?? null,
        user_id: user?.id ?? null,
        subject: options.subject,
        report_type: options.reportType ?? null,
        prompt_version: promptVersion,
        prompt_sha256: typeof result.prompt_sha256 === "string"
          ? result.prompt_sha256
          : null,
        summary: summary ?? null,
        audience: options.audience ?? null,
        goal: options.goal ?? null,
        tone: options.tone ?? null,
        timeframe: options.timeframe ?? null,
        language: options.language ?? null,
        comparison_targets: options.comparisonTargets ?? null,
        context_bundle_ids: options.contextBundleIds ?? null,
        brief: options.brief ?? null,
      };

      const { data: report, error } = await supabase
        .from("report")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (error) {
        throw error;
      }

      setReportData(report);
      toast({
        title: result.cached ? "Report cache reused" : "Report generated",
        description: result.cached
          ? "Identical inputs found an existing cached dashboard."
          : "Your report has been created successfully.",
      });

      return report;
    } catch (error) {
      console.error("Error building report:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate report",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsBuilding(false);
    }
  };

  return {
    buildReport,
    isBuilding,
    reportData,
  };
}
