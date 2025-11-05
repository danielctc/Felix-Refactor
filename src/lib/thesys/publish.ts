import type { FunctionsError } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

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
  readonly detailLevel?: 'brief' | 'balanced' | 'comprehensive';
}

export interface PublishDesignResult {
  readonly slug: string;
  readonly etag?: string;
  readonly cached?: boolean;
  readonly prompt_version?: unknown;
  readonly prompt_sha256?: unknown;
  readonly c1_response?: unknown;
  readonly rube_enrichment?: {
    attempted: boolean;
    success: boolean;
    insightCount: number;
    outcome: string;
  };
  readonly credits_used?: number;
  readonly control_frame_version?: string | null;
}

const cleanString = (value?: string) => value?.trim() ?? "";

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

  const { data, error } = await supabase.functions.invoke("build", {
    body: payload,
  });

  if (error) {
    const message =
      error instanceof Error
        ? error.message
        : (error as FunctionsError)?.message ?? "Failed to publish design";
    throw new Error(message);
  }

  return (data ?? {}) as PublishDesignResult;
}
