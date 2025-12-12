/**
 * Configuration constants for the build edge function
 * Extracted from index.ts for modularity
 */

import type { SectionTemplate, DetailLevel, ReportType } from './types.ts';

// Control frame toggle (defaults to true for backward compatibility)
export const ENABLE_CONTROL_FRAME = Deno.env.get("BUILD_ENABLE_CONTROL_FRAME") !== "false";

// ============= API Configuration =============

// OpenAI API configuration - GPT-5 flagship
export const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
export const OPENAI_MODEL = 'gpt-5-mini-2025-08-07';
export const OPENAI_TIMEOUT_MS = 180000; // 180s (3 min) timeout for one-shot full reports

// Google Gemini API configuration (Deep Research model - gemini-2.5-pro)
export const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent';
export const GEMINI_TIMEOUT_MS = 180000; // 180s (3 min) timeout for one-shot full reports

// Perplexity timeout
export const PERPLEXITY_TIMEOUT_MS = 120000; // 120s timeout for fallback 2

// Default fetch timeout
export const DEFAULT_FETCH_TIMEOUT_MS = 180000; // 3 minutes

// ============= Token Limits =============

export const TOKEN_LIMITS: Record<DetailLevel, number> = {
  brief: 4096,
  balanced: 8192,
  comprehensive: 12288
};

// ============= Chart Configuration =============

// V2 chart component names
export const V2_CHART_COMPONENTS = [
  'RadarChartV2',
  'BarChartV2',
  'LineChartV2',
  'PieChartV2',
  'AreaChartV2'
];

// All chart component names (including legacy)
export const ALL_CHART_COMPONENTS = [
  'RadarChart',
  'BarChart',
  'LineChart',
  'PieChart',
  'AreaChart',
  ...V2_CHART_COMPONENTS
];

// Base chart count per section by report type
export const BASE_CHARTS_PER_SECTION: Record<string, number> = {
  vendor: 3.5,
  technology: 3.8,
  practice: 3.2,
  comparison: 4.0,
  default: 3.3
};

// ============= Report Type Configuration =============

// Report type focus instructions (UK English, no weasel words)
export const REPORT_TYPE_FOCUS: Record<ReportType | 'default', string> = {
  technology: "Analyse technical architecture, performance benchmarks, and implementation requirements. State capabilities directly.",
  vendor: "Evaluate pricing, support quality, and total cost of ownership. Use specific figures and facts.",
  comparison: "Compare solutions directly across features, pricing, and performance. Include TechFitMap and ValueMap components.",
  practice: "Document proven implementation patterns and actionable recommendations. Be prescriptive, not suggestive.",
  default: "Analyse technical architecture, performance benchmarks, and implementation requirements. State capabilities directly."
};

// Valid slug prefixes for each report type
export const VALID_SLUG_PREFIXES: Record<string, string[]> = {
  technology: ['technology', 'tech'],
  vendor: ['vendor'],
  practice: ['practice'],
  comparison: ['comparison', 'compare'],
  other: ['other']
};

// ============= Section Templates =============

export const SECTION_TEMPLATES: Record<string, SectionTemplate[]> = {
  vendor: [
    { id: 'overview', name: 'Company Overview', focus: 'Company background, mission, market presence (500 words max)' },
    { id: 'differentiators', name: 'Key Differentiators', focus: 'Unique value propositions, competitive advantages (500 words max)' },
    { id: 'architecture', name: 'Architecture & Tech Stack', focus: 'Technical architecture, infrastructure (500 words max)' },
    { id: 'performance', name: 'Performance & Scalability', focus: 'Performance metrics, scaling capabilities (500 words max)' },
    { id: 'integrations', name: 'Integrations & Ecosystem', focus: 'API capabilities, third-party integrations (500 words max)' },
    { id: 'security', name: 'Security & Compliance', focus: 'Security posture, certifications (500 words max)' },
    { id: 'pricing', name: 'Pricing Models', focus: 'Pricing tiers, cost structure (500 words max)' },
    { id: 'tco', name: 'Total Cost of Ownership', focus: 'TCO analysis, ROI considerations (500 words max)' },
    { id: 'recommendations', name: 'Strategic Recommendations', focus: 'Adoption guidance, next steps (500 words max)' }
  ],
  technology: [
    { id: 'overview', name: 'Technology Overview', focus: 'Core capabilities, fundamental architecture (500 words max)' },
    { id: 'features', name: 'Key Features', focus: 'Major features, unique capabilities (500 words max)' },
    { id: 'implementation', name: 'Implementation Guide', focus: 'Setup, configuration, getting started (500 words max)' },
    { id: 'integration', name: 'Integration Patterns', focus: 'API usage, integration approaches (500 words max)' },
    { id: 'performance', name: 'Performance Analysis', focus: 'Benchmarks, optimisation strategies (500 words max)' },
    { id: 'scalability', name: 'Scalability & Limits', focus: 'Scaling strategies, known limitations (500 words max)' },
    { id: 'security', name: 'Security Features', focus: 'Security controls, best practices (500 words max)' },
    { id: 'ecosystem', name: 'Ecosystem & Community', focus: 'Community support, plugin ecosystem (500 words max)' },
    { id: 'recommendations', name: 'Recommendations', focus: 'Use case fit, adoption strategy (500 words max)' }
  ],
  practice: [
    { id: 'overview', name: 'Practice Overview', focus: 'Methodology fundamentals, core principles (500 words max)' },
    { id: 'principles', name: 'Key Principles', focus: 'Guiding principles, philosophy (500 words max)' },
    { id: 'adoption', name: 'Industry Adoption', focus: 'Adoption trends, case studies (500 words max)' },
    { id: 'implementation', name: 'Implementation Steps', focus: 'Step-by-step guidance, tooling (500 words max)' },
    { id: 'maturity', name: 'Maturity Models', focus: 'Assessment frameworks, maturity levels (500 words max)' },
    { id: 'challenges', name: 'Common Challenges', focus: 'Typical pitfalls, anti-patterns (500 words max)' },
    { id: 'tools', name: 'Tools & Technologies', focus: 'Supporting tools, automation (500 words max)' },
    { id: 'metrics', name: 'Metrics & Measurement', focus: 'KPIs, success indicators (500 words max)' },
    { id: 'recommendations', name: 'Adoption Recommendations', focus: 'Getting started, roadmap (500 words max)' }
  ],
  comparison: [
    { id: 'overview', name: 'Comparison Overview', focus: 'Solutions being compared, selection criteria (500 words max)' },
    { id: 'features', name: 'Feature Comparison', focus: 'Side-by-side feature analysis (500 words max)' },
    { id: 'architecture', name: 'Architecture Comparison', focus: 'Technical architecture differences (500 words max)' },
    { id: 'performance', name: 'Performance Comparison', focus: 'Benchmark comparisons, throughput (500 words max)' },
    { id: 'pricing', name: 'Pricing Comparison', focus: 'Cost analysis across solutions (500 words max)' },
    { id: 'integration', name: 'Integration Comparison', focus: 'Ecosystem and integration differences (500 words max)' },
    { id: 'strengths', name: 'Strengths & Weaknesses', focus: 'Pros and cons of each solution (500 words max)' },
    { id: 'usecases', name: 'Use Case Fit', focus: 'Best fit scenarios for each (500 words max)' },
    { id: 'recommendations', name: 'Final Recommendations', focus: 'Decision guidance, winner declaration (500 words max)' }
  ]
};

// Default section template for unknown report types
export const DEFAULT_SECTION_TEMPLATE: SectionTemplate[] = [
  { id: 'overview', name: 'Overview', focus: 'Introduction and context (500 words max)' },
  { id: 'analysis', name: 'Analysis', focus: 'Detailed analysis (500 words max)' },
  { id: 'recommendations', name: 'Recommendations', focus: 'Actionable recommendations (500 words max)' }
];
