import type { FunctionsError } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { REPORT_TIMEOUTS } from "@/lib/config/timeouts";

export interface PublishDesignOptions {
  readonly slug: string;
  readonly subject: string;
  readonly systemPromptOverride?: string;
  readonly tenantId?: string;
  readonly reportType?: string;
  readonly context?: Record<string, unknown>[];
  readonly comparisonWeights?: Record<string, unknown>;
  readonly sheetOverride?: string;
  readonly sentimentOptions?: Record<string, unknown>;
  readonly isConfidential?: boolean;
  readonly model?: string;
  readonly controlFrameId?: string;
  readonly detailLevel?: string;
  readonly chartDensity?: number;
  readonly theme?: 'default' | 'professional' | 'vibrant';
  readonly themeMode?: 'light' | 'dark';
  readonly includedSections?: string[];
  readonly meta?: Record<string, unknown>;
}

export interface PublishDesignResult {
  readonly slug: string;
  readonly etag?: string;
  readonly cached?: boolean;
  readonly prompt_version?: unknown;
  readonly prompt_sha256?: unknown;
  readonly c1_response?: unknown;
  readonly credits_used?: number;
  readonly control_frame_version?: string | null;
}

const cleanString = (value?: string) => value?.trim() ?? "";

// Categorize errors for better visibility and debugging
function categorizeError(message: string): string {
  const lowered = message.toLowerCase();
  
  if (lowered.includes('timeout') || lowered.includes('timed out')) {
    return 'TIMEOUT';
  }
  if (lowered.includes('rate limit') || lowered.includes('429')) {
    return 'RATE_LIMIT';
  }
  if (lowered.includes('unauthorized') || lowered.includes('401') || lowered.includes('api key')) {
    return 'AUTH_ERROR';
  }
  if (lowered.includes('network') || lowered.includes('fetch') || lowered.includes('connection')) {
    return 'NETWORK_ERROR';
  }
  if (lowered.includes('json') || lowered.includes('parse')) {
    return 'PARSE_ERROR';
  }
  if (lowered.includes('validation') || lowered.includes('invalid')) {
    return 'VALIDATION_ERROR';
  }
  if (lowered.includes('not found') || lowered.includes('404')) {
    return 'NOT_FOUND';
  }
  
  return 'UNKNOWN';
}

export async function publishDesign(
  options: PublishDesignOptions,
): Promise<PublishDesignResult> {
  const slug = cleanString(options.slug);
  const subject = cleanString(options.subject);

  if (!slug) {
    throw new Error("Slug is required to publish a design");
  }

  if (!subject) {
    throw new Error("Subject is required to publish a design");
  }

  const payload: Record<string, unknown> = {
    slug,
    subject,
  };

  const systemPrompt = cleanString(options.systemPromptOverride);
  if (systemPrompt) {
    payload.system_prompt_override = systemPrompt;
  }

  const tenantId = cleanString(options.tenantId);
  if (tenantId) {
    payload.tenant_id = tenantId;
  }

  const reportType = cleanString(options.reportType);
  if (reportType) {
    payload.report_type = reportType;
  }

  if (options.context && options.context.length > 0) {
    payload.context = options.context;
  }

  if (options.comparisonWeights) {
    payload.comparison_weights = options.comparisonWeights;
  }

  if (options.sheetOverride) {
    payload.sheet_override = options.sheetOverride;
  }

  if (options.sentimentOptions) {
    payload.sentiment_options = options.sentimentOptions;
  }

  if (options.isConfidential !== undefined) {
    payload.is_confidential = options.isConfidential;
  }

  if (options.model) {
    payload.model = options.model;
  }

  if (options.controlFrameId) {
    payload.control_frame_id = options.controlFrameId;
  }

  if (options.detailLevel) {
    payload.detail_level = options.detailLevel;
  }

  if (options.themeMode) {
    payload.theme_mode = options.themeMode;
  }

  if (options.includedSections && options.includedSections.length > 0) {
    payload.included_sections = options.includedSections;
  }

  if (options.chartDensity) {
    payload.chart_density = options.chartDensity;
  }

  if (options.theme) {
    payload.theme = options.theme;
  }

  if (options.meta) {
    payload.meta = options.meta;
  }

  console.log("📤 [publishDesign] Invoking build function with payload:", payload);
  
  try {
    // Set a timeout for the function call (uses shared config)
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Report generation timed out after ${REPORT_TIMEOUTS.EDGE_FUNCTION_MS / 60000} minutes`)), REPORT_TIMEOUTS.EDGE_FUNCTION_MS);
    });

    const invokePromise = supabase.functions.invoke("build", {
      body: payload,
    });

    const { data, error } = await Promise.race([invokePromise, timeoutPromise]) as Awaited<typeof invokePromise>;

    console.log("📥 [publishDesign] Response received:", { data, error });

    if (error) {
      // Categorize error for better visibility
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorCategory = categorizeError(errorMessage);
      
      console.error("❌ [publishDesign] Error from build function:", {
        message: errorMessage,
        category: errorCategory,
        slug,
        reportType: payload.report_type,
      });
      
      // Log error to edge_function_errors table with category
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const { error: logError } = await supabase.from('edge_function_errors').insert([{
          function_name: 'build',
          error_message: errorMessage,
          error_stack: error instanceof Error ? error.stack : undefined,
          user_id: user?.id,
          metadata: { 
            slug,
            reportType: payload.report_type as string,
            category: errorCategory,
            timestamp: new Date().toISOString(),
          } as any
        }]);
        
        if (logError) {
          console.error('Failed to log edge function error:', logError);
        }
      } catch (logErr) {
        console.error('Exception while logging error:', logErr);
      }
      
      // Mark dashboard as failed with categorized error
      try {
        const { error: updateError } = await supabase
          .from('dashboard')
          .update({ 
            processing_status: 'failed',
            processing_error: `[${errorCategory}] ${errorMessage}`,
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
        
        if (updateError) {
          console.error('Failed to update dashboard status:', updateError);
        }
      } catch (updateErr) {
        console.error('Exception while updating dashboard:', updateErr);
      }
      
      const message =
        error instanceof Error
          ? error.message
          : (error as FunctionsError)?.message ?? "Failed to publish design";
      throw new Error(`[${errorCategory}] ${message}`);
    }

    if (!data) {
      console.error("❌ [publishDesign] No data returned from build function");
      
      // Mark as failed
      try {
        const { error: updateError } = await supabase
          .from('dashboard')
          .update({ 
            processing_status: 'failed',
            processing_error: 'Build function returned no data',
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
        
        if (updateError) {
          console.error('Failed to update dashboard status:', updateError);
        }
      } catch (updateErr) {
        console.error('Exception while updating dashboard:', updateErr);
      }
      
      throw new Error("Build function returned no data");
    }

    console.log("✅ [publishDesign] Successfully received data from build function");
    return (data ?? {}) as PublishDesignResult;
    
  } catch (error) {
    // Handle timeout or other errors
    console.error("❌ [publishDesign] Exception during build:", error);
    
    // Mark dashboard as failed
    try {
      const { error: updateError } = await supabase
        .from('dashboard')
        .update({ 
          processing_status: 'failed',
          processing_error: error instanceof Error ? error.message : 'Unknown error',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
      
      if (updateError) {
        console.error('Failed to update dashboard status:', updateError);
      }
    } catch (updateErr) {
      console.error('Exception while updating dashboard:', updateErr);
    }
    
    throw error;
  }
}
