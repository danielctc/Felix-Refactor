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

// Error categories for better visibility and debugging
export type ErrorCategory = 
  | 'TIMEOUT'
  | 'RATE_LIMIT'
  | 'AUTH_ERROR'
  | 'NETWORK_ERROR'
  | 'PARSE_ERROR'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CREDITS_EXHAUSTED'
  | 'API_ERROR'
  | 'UNKNOWN';

export interface CategorizedError {
  category: ErrorCategory;
  message: string;
  isRetryable: boolean;
  userFriendlyMessage: string;
  suggestedAction?: string;
}

// Categorize errors for better visibility and debugging
export function categorizeError(message: string): CategorizedError {
  const lowered = message.toLowerCase();
  
  if (lowered.includes('timeout') || lowered.includes('timed out') || lowered.includes('aborted')) {
    return {
      category: 'TIMEOUT',
      message,
      isRetryable: true,
      userFriendlyMessage: 'Report generation timed out',
      suggestedAction: 'Try reducing Maximum Detail settings or Chart Density'
    };
  }
  if (lowered.includes('rate limit') || lowered.includes('429')) {
    return {
      category: 'RATE_LIMIT',
      message,
      isRetryable: true,
      userFriendlyMessage: 'AI service is temporarily overloaded',
      suggestedAction: 'Please wait a few minutes and try again'
    };
  }
  if (lowered.includes('unauthorized') || lowered.includes('401') || lowered.includes('api key')) {
    return {
      category: 'AUTH_ERROR',
      message,
      isRetryable: false,
      userFriendlyMessage: 'Authentication error with AI service',
      suggestedAction: 'Contact support if this persists'
    };
  }
  if (lowered.includes('network') || lowered.includes('fetch') || lowered.includes('connection') || lowered.includes('econnreset')) {
    return {
      category: 'NETWORK_ERROR',
      message,
      isRetryable: true,
      userFriendlyMessage: 'Network connection issue',
      suggestedAction: 'Check your connection and try again'
    };
  }
  if (lowered.includes('json') || lowered.includes('parse') || lowered.includes('syntax')) {
    return {
      category: 'PARSE_ERROR',
      message,
      isRetryable: true,
      userFriendlyMessage: 'AI response was malformed',
      suggestedAction: 'Try generating the report again'
    };
  }
  if (lowered.includes('validation') || lowered.includes('invalid')) {
    return {
      category: 'VALIDATION_ERROR',
      message,
      isRetryable: false,
      userFriendlyMessage: 'Invalid input parameters',
      suggestedAction: 'Check your report settings and try again'
    };
  }
  if (lowered.includes('not found') || lowered.includes('404')) {
    return {
      category: 'NOT_FOUND',
      message,
      isRetryable: false,
      userFriendlyMessage: 'Required resource not found',
      suggestedAction: 'Contact support if this persists'
    };
  }
  if (lowered.includes('credit') || lowered.includes('token') || lowered.includes('quota')) {
    return {
      category: 'CREDITS_EXHAUSTED',
      message,
      isRetryable: false,
      userFriendlyMessage: 'You have run out of report credits',
      suggestedAction: 'Request additional credits from your administrator'
    };
  }
  if (lowered.includes('api') || lowered.includes('500') || lowered.includes('502') || lowered.includes('503')) {
    return {
      category: 'API_ERROR',
      message,
      isRetryable: true,
      userFriendlyMessage: 'AI service encountered an error',
      suggestedAction: 'Please try again in a few minutes'
    };
  }
  
  return {
    category: 'UNKNOWN',
    message,
    isRetryable: true,
    userFriendlyMessage: 'An unexpected error occurred',
    suggestedAction: 'Please try again or contact support'
  };
}

// Send admin alert for report failures
async function sendAdminAlert(options: {
  slug: string;
  userEmail: string;
  userName?: string;
  reportTitle?: string;
  errorMessage: string;
  errorCategory: ErrorCategory;
  reportType?: string;
  duration?: number;
}) {
  try {
    console.log('📧 [publishDesign] Sending admin alert for failure:', {
      slug: options.slug,
      category: options.errorCategory,
    });
    
    const { error } = await supabase.functions.invoke('send-admin-alert', {
      body: {
        alertType: 'report_failed',
        reportSlug: options.slug,
        userEmail: options.userEmail,
        userName: options.userName,
        reportTitle: options.reportTitle || options.slug,
        errorMessage: `[${options.errorCategory}] ${options.errorMessage}`,
        reportType: options.reportType,
        requestId: `frontend-${Date.now()}`,
      }
    });
    
    if (error) {
      console.error('❌ [publishDesign] Failed to send admin alert:', error);
    } else {
      console.log('✅ [publishDesign] Admin alert sent successfully');
    }
  } catch (alertError) {
    console.error('❌ [publishDesign] Exception sending admin alert:', alertError);
  }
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
  
  // Get user info for alerts
  let userEmail = 'unknown';
  let userName: string | undefined;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    userEmail = user?.email || 'unknown';
    
    // Try to get user profile for name
    if (user?.id) {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('company_name')
        .eq('user_id', user.id)
        .single();
      userName = profile?.company_name || undefined;
    }
  } catch (e) {
    console.warn('[publishDesign] Could not get user info:', e);
  }
  
  const startTime = Date.now();
  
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

    // Handle fire-and-forget pattern - backend returns early with processing status
    if (data && data.status === 'processing') {
      console.log("📤 [publishDesign] Generation started in background, returning early");
      return {
        slug: data.slug,
        status: 'processing'
      } as unknown as PublishDesignResult;
    }

    if (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      const categorized = categorizeError(errorMessage);
      
      console.error("❌ [publishDesign] Error from build function:", {
        message: errorMessage,
        category: categorized.category,
        slug,
        reportType: payload.report_type,
        duration,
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
            category: categorized.category,
            isRetryable: categorized.isRetryable,
            duration_ms: duration,
            source: 'frontend',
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
            processing_error: `[${categorized.category}] ${categorized.userFriendlyMessage}. ${categorized.suggestedAction || ''}`,
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
        
        if (updateError) {
          console.error('Failed to update dashboard status:', updateError);
        }
      } catch (updateErr) {
        console.error('Exception while updating dashboard:', updateErr);
      }
      
      // Send admin alert for the failure
      await sendAdminAlert({
        slug,
        userEmail,
        userName,
        reportTitle: subject,
        errorMessage,
        errorCategory: categorized.category,
        reportType: reportType || undefined,
        duration,
      });
      
      const message =
        error instanceof Error
          ? error.message
          : (error as FunctionsError)?.message ?? "Failed to publish design";
      throw new Error(`[${categorized.category}] ${message}`);
    }

    if (!data) {
      const duration = Date.now() - startTime;
      console.error("❌ [publishDesign] No data returned from build function");
      
      const categorized = categorizeError('No data returned from build function');
      
      // Mark as failed
      try {
        const { error: updateError } = await supabase
          .from('dashboard')
          .update({ 
            processing_status: 'failed',
            processing_error: `[${categorized.category}] Build function returned no data`,
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
        
        if (updateError) {
          console.error('Failed to update dashboard status:', updateError);
        }
      } catch (updateErr) {
        console.error('Exception while updating dashboard:', updateErr);
      }
      
      // Send admin alert
      await sendAdminAlert({
        slug,
        userEmail,
        userName,
        reportTitle: subject,
        errorMessage: 'Build function returned no data',
        errorCategory: categorized.category,
        reportType: reportType || undefined,
        duration,
      });
      
      throw new Error("Build function returned no data");
    }

    console.log("✅ [publishDesign] Successfully received data from build function");
    return (data ?? {}) as PublishDesignResult;
    
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const categorized = categorizeError(errorMessage);
    
    // Handle timeout or other errors
    console.error("❌ [publishDesign] Exception during build:", {
      error,
      category: categorized.category,
      duration,
    });
    
    // Mark dashboard as failed
    try {
      const { error: updateError } = await supabase
        .from('dashboard')
        .update({ 
          processing_status: 'failed',
          processing_error: `[${categorized.category}] ${categorized.userFriendlyMessage}. ${categorized.suggestedAction || ''}`,
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
      
      if (updateError) {
        console.error('Failed to update dashboard status:', updateError);
      }
    } catch (updateErr) {
      console.error('Exception while updating dashboard:', updateErr);
    }
    
    // Send admin alert for the failure (only if not already sent in error block above)
    if (!errorMessage.startsWith('[')) {
      await sendAdminAlert({
        slug,
        userEmail,
        userName,
        reportTitle: subject,
        errorMessage,
        errorCategory: categorized.category,
        reportType: reportType || undefined,
        duration,
      });
    }
    
    throw error;
  }
}
