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
  isConfidential?: boolean;
  model?: string;
  controlFrameId?: string;
  detailLevel?: 'brief' | 'balanced' | 'comprehensive';
  themeMode?: 'light' | 'dark';
  includedSections?: string[];
  // Advanced Customization
  customization?: {
    layout?: {
      density?: string;
      columnCount?: string;
      cardStyle?: string;
      maxWidth?: string;
    };
    typography?: {
      headingFont?: string;
      bodyFont?: string;
      monoFont?: string;
      scale?: string;
      headingWeight?: string;
    };
    chartStyle?: {
      colorPalette?: string;
      chartType?: string;
      showGrid?: boolean;
      showLegend?: boolean;
      customColors?: string[];
    };
    components?: {
      showMiniCards?: boolean;
      showAccordions?: boolean;
      showTables?: boolean;
      showQuotes?: boolean;
      showBadges?: boolean;
      maxChartsPerSection?: number;
    };
    maxDetailLevel?: {
      wordCount?: string;
      contextDepth?: string;
      chartCount?: string;
    };
  };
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
    console.log("🏗️ [useReportBuilder] buildReport called with options:", options);
    setIsBuilding(true);
    setReportData(null);

    try {
      const slug = options.slug.trim();
      if (!slug) {
        console.error("❌ [useReportBuilder] Slug is empty");
        throw new Error("A slug is required before building a report.");
      }

      console.log("📤 [useReportBuilder] Calling publishDesign...");
      
      // Add timeout warning after 2 minutes
      const warningTimeout = setTimeout(() => {
        console.warn("⚠️ [useReportBuilder] Report generation taking longer than expected...");
        toast({
          title: "Still processing...",
          description: "This is taking longer than usual. Please be patient.",
        });
      }, 2 * 60 * 1000);

      const result = await publishDesign({
        slug,
        subject: options.subject,
        reportType: options.reportType,
        context: normalizeContext(options.context),
        systemPromptOverride: options.systemPrompt,
        comparisonWeights: options.comparisonWeights,
        sheetOverride: options.sheetOverride,
        sentimentOptions: options.sentimentOptions,
        isConfidential: options.isConfidential,
        model: options.model,
        controlFrameId: options.controlFrameId,
        detailLevel: options.detailLevel,
        themeMode: options.themeMode,
        includedSections: options.includedSections,
        customization: options.customization,
      });

      clearTimeout(warningTimeout);
      console.log("📥 [useReportBuilder] publishDesign result:", result);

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

      // Extract metadata from result
      const rubeInsightsCount = result.rube_enrichment?.insightCount || 0;
      const creditsUsed = result.credits_used || 1;
      const controlFrameVersion = result.control_frame_version || null;

      const payload: TablesInsert<"report"> = {
        slug,
        title: options.title,
        content: (result.c1_response as any) ?? null,
        user_id: user?.id ?? null,
        is_confidential: options.isConfidential ?? false,
        detail_level: options.detailLevel || null,
        rube_insights_count: rubeInsightsCount,
        credits_used: creditsUsed,
        control_frame_version: controlFrameVersion,
      };

      console.log("💾 [useReportBuilder] Upserting report to database...", payload);
      const { data: report, error } = await supabase
        .from("report")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (error) {
        console.error("❌ [useReportBuilder] Database upsert error:", error);
        throw error;
      }

      console.log("✅ [useReportBuilder] Report saved to database:", report);
      setReportData(report);
      toast({
        title: result.cached ? "Report cache reused" : "Report generated",
        description: result.cached
          ? "Identical inputs found an existing cached dashboard."
          : "Your report has been created successfully.",
      });

      return report;
    } catch (error) {
      console.error("💥 [useReportBuilder] Error building report:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate report",
        variant: "destructive",
      });
      throw error;
    } finally {
      console.log("🏁 [useReportBuilder] buildReport finished, isBuilding=false");
      setIsBuilding(false);
    }
  };

  return {
    buildReport,
    isBuilding,
    reportData,
  };
}
