/**
 * Request validation for build endpoint
 * Validates incoming build requests
 */

import { validateContextItem, type ContextItem } from './context.ts';

export interface BuildRequest {
  slug: string;
  subject: string;
  system_prompt_override?: string;
  tenant_id?: string;
  context?: ContextItem[];
  comparison_weights?: Record<string, unknown>;
  sheet_override?: string;
  sentiment_options?: Record<string, unknown>;
  report_type?: string;
  is_confidential?: boolean;
  model?: string;
  control_frame_id?: string;
  detail_level?: 'brief' | 'balanced' | 'comprehensive';
  theme_mode?: 'light' | 'dark';
  included_sections?: string[];
  rebuild?: boolean;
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

export type ValidationResult = 
  | { valid: false; error: string } 
  | { valid: true; data: BuildRequest };

/**
 * Validate incoming build request
 */
export function validateBuildRequest(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be an object' };
  }
  
  const candidate = body as Record<string, unknown>;
  
  // Validate required fields
  if (typeof candidate.slug !== 'string' || candidate.slug.length === 0 || candidate.slug.length > 128) {
    return { valid: false, error: 'slug must be a string between 1-128 characters' };
  }
  if (!/^[a-zA-Z0-9-_]+$/.test(candidate.slug)) {
    return { valid: false, error: 'slug must only contain alphanumeric characters, hyphens, and underscores' };
  }
  if (typeof candidate.subject !== 'string' || candidate.subject.length === 0 || candidate.subject.length > 512) {
    return { valid: false, error: 'subject must be a string between 1-512 characters' };
  }
  
  // Validate optional fields
  if (candidate.system_prompt_override !== undefined) {
    if (typeof candidate.system_prompt_override !== 'string' || candidate.system_prompt_override.length === 0 || candidate.system_prompt_override.length > 16000) {
      return { valid: false, error: 'system_prompt_override must be a string between 1-16000 characters' };
    }
  }
  
  if (candidate.tenant_id !== undefined && typeof candidate.tenant_id !== 'string') {
    return { valid: false, error: 'tenant_id must be a string' };
  }
  
  if (candidate.context !== undefined) {
    if (!Array.isArray(candidate.context) || candidate.context.length > 50) {
      return { valid: false, error: 'context must be an array with max 50 items' };
    }
    for (const item of candidate.context) {
      const validated = validateContextItem(item);
      if (!validated) {
        return { valid: false, error: 'Invalid context item format' };
      }
    }
  }
  
  if (candidate.detail_level !== undefined) {
    if (!['brief', 'balanced', 'comprehensive'].includes(candidate.detail_level as string)) {
      return { valid: false, error: 'detail_level must be one of: brief, balanced, comprehensive' };
    }
  }
  
  if (candidate.theme_mode !== undefined) {
    if (!['light', 'dark'].includes(candidate.theme_mode as string)) {
      return { valid: false, error: 'theme_mode must be one of: light, dark' };
    }
  }
  
  if (candidate.included_sections !== undefined) {
    if (!Array.isArray(candidate.included_sections) || candidate.included_sections.length > 20) {
      return { valid: false, error: 'included_sections must be an array with max 20 items' };
    }
    for (const section of candidate.included_sections) {
      if (typeof section !== 'string' || section.length === 0 || section.length > 128) {
        return { valid: false, error: 'included_sections items must be strings between 1-128 characters' };
      }
    }
  }
  
  return {
    valid: true,
    data: {
      slug: candidate.slug as string,
      subject: candidate.subject as string,
      system_prompt_override: candidate.system_prompt_override as string | undefined,
      tenant_id: candidate.tenant_id as string | undefined,
      context: candidate.context ? (candidate.context as unknown[]).map(item => validateContextItem(item)!).filter(Boolean) : undefined,
      comparison_weights: candidate.comparison_weights as Record<string, unknown> | undefined,
      sheet_override: candidate.sheet_override as string | undefined,
      sentiment_options: candidate.sentiment_options as Record<string, unknown> | undefined,
      report_type: candidate.report_type as string | undefined,
      is_confidential: candidate.is_confidential as boolean | undefined,
      model: candidate.model as string | undefined,
      control_frame_id: candidate.control_frame_id as string | undefined,
      detail_level: candidate.detail_level as 'brief' | 'balanced' | 'comprehensive' | undefined,
      theme_mode: candidate.theme_mode as 'light' | 'dark' | undefined,
      included_sections: candidate.included_sections as string[] | undefined,
      rebuild: candidate.rebuild as boolean | undefined,
      customization: candidate.customization as BuildRequest['customization'] | undefined,
    }
  };
}

export const MAX_CONTEXT_ITEMS = 50;
