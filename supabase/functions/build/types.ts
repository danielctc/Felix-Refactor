/**
 * Type definitions for the build edge function
 * Extracted from index.ts for modularity
 */

// Hybrid AI generation options
export interface HybridGenerationOptions {
  requestId: string;
  subject: string;
  report_type: string;
  expectedChartCount: number;
  userMessage: string;
  controlFrame: Record<string, unknown> | null;
  detailLevel?: string;
}

// Section template for chunked generation
export interface SectionTemplate {
  id: string;
  name: string;
  focus: string;
}

// Comparison optimization settings
export interface ComparisonOptimizations {
  timeoutMs: number;
  retries: number;
  chartCount: number;
  useLiteMode: boolean;
}

// Chart placeholder structure
export interface ChartPlaceholder {
  placeholder: string;
  type: string;
  title: string;
  path: string[];
}

// Retry chart generation options
export interface RetryChartOptions {
  requestId: string;
  subject: string;
  contentData: any;
  placeholders?: ChartPlaceholder[];
}

// Report progress update
export interface ProgressUpdate {
  stage: string;
  progress: number;
  currentSection?: string;
  sectionsComplete?: number;
  sectionsTotal?: number;
  chartsGenerated?: number;
  chartsTarget?: number;
  toolCallsCompleted?: number;
  toolCallsTotal?: number;
  estimatedTimeRemaining?: number;
}

// Token limits by detail level
export type DetailLevel = 'brief' | 'balanced' | 'comprehensive';

// Report type focus map
export type ReportType = 'technology' | 'vendor' | 'comparison' | 'practice';

// API provider result
export interface ProviderResult {
  content: any;
  duration: number;
  usedFallback: boolean;
  provider: 'openai' | 'gemini' | 'perplexity';
}

// JSON repair result
export interface JSONRepairResult {
  repaired: string;
  fixes: string[];
}
