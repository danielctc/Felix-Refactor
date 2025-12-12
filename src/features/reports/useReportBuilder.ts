import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { publishDesign } from "@/lib/thesys";
import type { PublishDesignOptions } from "@/lib/thesys";
import { useToast } from "@/hooks/use-toast";
import { enhancePracticePrompt, buildPracticeContext } from "@/features/report-wizard/practicePromptEnhancer";
import type { PracticeEnhancementConfig } from "@/features/report-wizard/practicePromptEnhancer";
import { buildAgileRolloutSystemPrompt, buildAgileUserPrompt, type AgileRolloutConfig } from "@/features/report-wizard/agileRolloutPromptEnhancer";
import { extractPracticeConfig, extractAgileConfig, isAgileReport } from "@/features/report-wizard/practiceFieldExtractor";
import { REPORT_TIMEOUTS, REPORT_TIME_ESTIMATES } from "@/lib/config/timeouts";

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
  detailLevel?: "brief" | "balanced" | "comprehensive";
  chartDensity?: number;
  theme?: 'default' | 'professional' | 'vibrant';
  themeMode?: 'light' | 'dark';
  includedSections?: string[];
  // Practice report specific fields
  practiceEnhancement?: PracticeEnhancementConfig;
  // Agile rollout specific fields
  agileRolloutConfig?: AgileRolloutConfig;
  // Custom wizard metadata
  meta?: Record<string, unknown>;
  onProgressUpdate?: (stage: 'validating' | 'working' | 'combining' | 'saving') => void;
  onError?: (error: Error, details?: { requestId?: string; payload?: unknown; response?: unknown }) => void;
}

type PublishPayloadType = PublishDesignOptions;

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
  const { toast, dismiss } = useToast();
  const queryClient = useQueryClient();

  const pollForCompletion = async (slug: string, maxAttempts = REPORT_TIMEOUTS.MAX_POLL_ATTEMPTS): Promise<any> => {
    let attempts = 0;
    const pollInterval = REPORT_TIMEOUTS.POLL_INTERVAL_MS;

    while (attempts < maxAttempts) {
      try {
        // Check dashboard table first (where backend saves), then fall back to report table
        const { data: dashboardData, error: dashboardError } = await supabase
          .from("dashboard")
          .select("c1_response, processing_status")
          .eq("slug", slug)
          .maybeSingle();

        if (!dashboardError && dashboardData) {
          // Check if processing is complete
          if (dashboardData.processing_status === 'completed' || dashboardData.processing_status === 'complete') {
            const content = dashboardData.c1_response as any;
            if (content) {
              // Check for structured format (new) or thesys format or component format
              const hasStructuredFormat = content?.sections && content?.reportTitle;
              const hasThesysFormat = content?.thesys?.tree?.root;
              const hasComponentFormat = content?.component;
              
              if (hasStructuredFormat || hasThesysFormat || hasComponentFormat) {
                const sections = content?.sections?.length || 0;
                console.log(`✅ Report generation complete: ${sections} sections (dashboard)`);
                return content;
              }
            }
          } else if (dashboardData.processing_status === 'failed') {
            throw new Error("Report generation failed on the server");
          }
        }

        // Fallback: Also check report table
        const { data: reportData, error: reportError } = await supabase
          .from("report")
          .select("content, status")
          .eq("slug", slug)
          .maybeSingle();

        if (!reportError && reportData?.content) {
          const reportContent = reportData.content as any;
          
          // Support structured format, component format, and legacy format
          const hasStructuredFormat = reportContent?.sections && reportContent?.reportTitle;
          const hasComponentFormat = reportContent?.component;
          const hasLegacyFormat = reportContent?.hero && reportContent?.sections?.length > 0;
          
          if (hasStructuredFormat || hasComponentFormat || (hasLegacyFormat && reportContent?.meta?.generatedAt)) {
            const sections = reportContent?.sections?.length || 0;
            console.log(`✅ Report generation complete: ${sections} sections (report table)`);
            return reportContent;
          }
        }

        console.log(`⏳ Poll attempt ${attempts + 1}/${maxAttempts}`);
        attempts++;
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
      } catch (error) {
        console.error(`❌ Error during polling attempt ${attempts + 1}:`, error);
        attempts++;
        if (attempts >= maxAttempts) {
          throw new Error("Report generation timed out - please check the report page to see if partial results are available");
        }
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
      }
    }

    throw new Error("Maximum polling attempts reached - the report may still be generating");
  };

  const buildReport = async (options: BuildReportOptions) => {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.log(`🏗️ [useReportBuilder] buildReport called with requestId: ${requestId}`, options);
    setIsBuilding(true);
    setReportData(null);

    let publishPayload: PublishPayloadType | null = null;
    const maxWaitTime = REPORT_TIMEOUTS.CLIENT_OVERALL_MS;
    const startTime = Date.now();

    try {
      const slug = options.slug.trim();
      if (!slug) {
        console.error(`❌ [useReportBuilder:${requestId}] Slug is empty`);
        const error = new Error("A slug is required before building a report.");
        options.onError?.(error, { requestId });
        throw error;
      }

      options.onProgressUpdate?.('validating');
      console.log(`📤 [useReportBuilder:${requestId}] Calling publishDesign...`);
      
      // Enhance system prompt for practice reports
      let enhancedSystemPrompt = options.systemPrompt;
      
      // === PRACTICE ENHANCEMENT (with fallback extraction) ===
      let practiceConfig = options.practiceEnhancement;
      let agileConfig = options.agileRolloutConfig;
      
      // Fallback: Extract from wizard_data if not provided directly
      if (!practiceConfig && options.reportType === 'practice' && options.meta?.wizard_data) {
        const wizardData = options.meta.wizard_data as Record<string, unknown>;
        const wizardName = (options.meta as any)?.wizard_name;
        practiceConfig = extractPracticeConfig(wizardData, wizardName, options.reportType) || undefined;
        console.log(`📋 [useReportBuilder:${requestId}] Fallback practice config extraction:`, !!practiceConfig);
      }
      
      // Fallback: Extract agile config if not provided and this looks like agile report
      if (!agileConfig && options.reportType === 'practice' && options.meta?.wizard_data) {
        const wizardData = options.meta.wizard_data as Record<string, unknown>;
        const wizardSlug = (options.meta as any)?.wizard_slug;
        const wizardName = (options.meta as any)?.wizard_name;
        
        if (isAgileReport(wizardData, wizardSlug, wizardName)) {
          agileConfig = extractAgileConfig(wizardData, wizardName, options.detailLevel) || undefined;
          console.log(`📋 [useReportBuilder:${requestId}] Fallback agile config extraction:`, !!agileConfig);
        }
      }
      
      // === AGILE ROLLOUT ENHANCEMENT ===
      // Check if this is an agile practice report with rollout config
      if (options.reportType === 'practice' && 
          practiceConfig?.practiceArea?.toLowerCase().includes('agile') && 
          agileConfig) {
        // Build agile-specific system prompt
        enhancedSystemPrompt = buildAgileRolloutSystemPrompt({
          depthLevel: agileConfig.depthLevel,
          locale: 'en-GB'
        });
        
        // Build structured user prompt with agile parameters
        const agileUserPrompt = buildAgileUserPrompt(agileConfig);
        
        // Update the subject to include agile context
        options.subject = agileUserPrompt;
        
        console.log(`🎯 [useReportBuilder:${requestId}] Enhanced with agile rollout plan generation`);
      } else if (options.reportType === 'practice' && practiceConfig) {
        // Standard practice report enhancement
        const contextBlock = buildPracticeContext(practiceConfig);
        const enhancementBlock = enhancePracticePrompt(practiceConfig);
        enhancedSystemPrompt = `${contextBlock}\n\n${enhancementBlock}\n\n${options.systemPrompt || ''}`;
        console.log(`✨ [useReportBuilder:${requestId}] Enhanced practice report prompt with adoption roadmap`);
      }
      
      // Add timeout warning after 3 minutes for comprehensive reports
      const warningTimeout = setTimeout(() => {
        console.warn(`⚠️ [useReportBuilder:${requestId}] Report generation taking longer than expected...`);
        toast({
          title: "Still processing...",
          description: "Comprehensive reports with many sections can take 5-15 minutes. Please be patient.",
          duration: 10000,
        });
      }, REPORT_TIMEOUTS.WARNING_TOAST_MS);

      publishPayload = {
        slug,
        subject: options.subject,
        reportType: options.reportType,
        context: normalizeContext(options.context),
        systemPromptOverride: enhancedSystemPrompt,
        comparisonWeights: options.comparisonWeights,
        sheetOverride: options.sheetOverride,
        sentimentOptions: options.sentimentOptions,
        isConfidential: options.isConfidential,
        model: options.model,
        controlFrameId: options.controlFrameId,
        detailLevel: options.detailLevel,
        chartDensity: options.chartDensity,
        theme: options.theme,
        themeMode: options.themeMode,
        includedSections: options.includedSections,
        meta: options.meta,
      };

      console.log(`📋 [useReportBuilder:${requestId}] VALIDATION CHECK:`, {
        slug,
        slugPrefix: slug.split('-')[0],
        reportType: options.reportType,
        subject: options.subject,
        match: slug.split('-')[0] === options.reportType || slug.startsWith(options.reportType || ''),
      });

      // VALIDATION: Log warning if slug prefix doesn't match reportType (but don't throw)
      if (slug && options.reportType) {
        const slugPrefix = slug.split('-')[0];
        if (slugPrefix !== options.reportType && !slugPrefix.includes('custom')) {
          console.warn(`⚠️ [useReportBuilder:${requestId}] Slug/reportType mismatch detected (will be corrected by backend):`, {
            slugPrefix,
            reportType: options.reportType,
            slug,
            subject: options.subject,
          });
        }
      }

      console.log(`📋 [useReportBuilder:${requestId}] Payload:`, publishPayload);

      // Wrap publishDesign with overall timeout
      const buildPromise = publishDesign(publishPayload);
      const overallTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Report generation exceeded 10 minute limit')), maxWaitTime)
      );

      const result = await Promise.race([buildPromise, overallTimeout]) as Awaited<typeof buildPromise>;

      clearTimeout(warningTimeout);
      console.log(`📥 [useReportBuilder:${requestId}] publishDesign result:`, result);
      
      // Check if we got a processing status response (new async pattern)
      options.onProgressUpdate?.('working');
      let finalResult = result;
      const resultStatus = (result as any).status;
      if (resultStatus === 'processing') {
        console.log(`⏳ [useReportBuilder:${requestId}] Report is processing, starting to poll...`);
        const estimatedTime = REPORT_TIME_ESTIMATES[options.detailLevel || 'balanced'] || REPORT_TIME_ESTIMATES.balanced;
        toast({
          title: "Generating your report...",
          description: `Processing in real-time. Estimated: ${estimatedTime}.`,
          duration: 5000,
        });
        
        try {
          const c1_response = await pollForCompletion(slug);
          // Replace result with polled data
          finalResult = { ...result, c1_response };
          console.log(`✅ [useReportBuilder:${requestId}] Polling complete, report ready!`);
          
          toast({
            title: "Report ready! 🎉",
            description: "Your report has been generated successfully. We've also sent you an email notification.",
            duration: 5000,
          });
        } catch (pollError) {
          console.error(`❌ [useReportBuilder:${requestId}] Polling failed:`, pollError);
          options.onError?.(pollError as Error, { requestId, payload: publishPayload, response: result });
          throw pollError;
        }
      }

      options.onProgressUpdate?.('saving');

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const summary = extractSummary(finalResult.c1_response);
      const promptVersion =
        typeof finalResult.prompt_version === "number"
          ? finalResult.prompt_version
          : typeof finalResult.prompt_version === "string"
            ? Number.parseInt(finalResult.prompt_version, 10) || null
            : null;

      // Extract metadata from result
      const creditsUsed = finalResult.credits_used || 1;
      const controlFrameVersion = finalResult.control_frame_version || null;

      const payload: TablesInsert<"report"> = {
        slug,
        title: options.title,
        content: (result.c1_response as any) ?? null,
        user_id: user?.id ?? null,
        is_confidential: options.isConfidential ?? false,
        detail_level: options.detailLevel || null,
        credits_used: creditsUsed,
        control_frame_version: controlFrameVersion,
      };

      console.log(`💾 [useReportBuilder:${requestId}] Upserting report to database...`, payload);
      const { data: report, error } = await supabase
        .from("report")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (error) {
        console.error(`❌ [useReportBuilder:${requestId}] Database upsert error:`, error);
        options.onError?.(error as Error, { requestId, payload: publishPayload, response: finalResult });
        throw error;
      }

      console.log(`✅ [useReportBuilder:${requestId}] Report saved to database:`, report);
      setReportData(report);
      
      // Dismiss all toasts (including the generating toast)
      dismiss();
      console.log('[ReportBuilder] Dismissed all toasts');
      
      // Invalidate queries to refresh UI
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', slug] });
      console.log(`[ReportBuilder] Invalidated caches for slug: ${slug}`);
      
      toast({
        title: finalResult.cached ? "Report cache reused" : "Report generated",
        description: finalResult.cached
          ? "Identical inputs found an existing cached dashboard."
          : "Your report has been created successfully. A confirmation email has been sent to your inbox.",
      });

      return report;
    } catch (error) {
      console.error(`💥 [useReportBuilder:${requestId}] Error building report:`, error);
      
      let errorMessage = "Failed to generate report";
      if (error instanceof Error) {
        errorMessage = error.message;
        // Check if it's a backend validation error
        if (errorMessage.includes("included_sections")) {
          errorMessage = "Too many sections selected (max 20). Please reduce your selection.";
        } else if (errorMessage.includes("timeout") || errorMessage.includes("timed out")) {
          errorMessage = "Report generation timed out. The server may be busy. Please try again.";
        }
      }
      
      options.onError?.(new Error(errorMessage), { 
        requestId, 
        payload: publishPayload, 
        response: error 
      });
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      
      throw error;
    } finally {
      console.log(`🏁 [useReportBuilder:${requestId}] buildReport finished, isBuilding=false`);
      setIsBuilding(false);
    }
  };

  return {
    buildReport,
    isBuilding,
    reportData,
  };
}
