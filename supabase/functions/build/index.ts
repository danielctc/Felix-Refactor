// @ts-nocheck
import { createClient } from "@supabase/supabase-js";

import { replaceBannedTerms } from "./banned-terms.ts";
import { applyControlFrameTemplate, buildThesysMessages } from "./control-frame.ts";
import { enrichReportWithTools, updateReportProgress } from "./tool-integration.ts";
import { calculateQualityScore, selectExperiment, updateExperimentStats } from "./quality-scoring.ts";
import { generateReportInChunks } from "./chunked-generation.ts";
import { logEdgeFunctionError } from "../_shared/error-logger.ts";
import { validateAndCorrectReportType, updateReportType, generateContentIsolationInstructions } from "./report-type-validator.ts";

// Control frame toggle (defaults to true for backward compatibility)
const ENABLE_CONTROL_FRAME = Deno.env.get("BUILD_ENABLE_CONTROL_FRAME") !== "false";

import {
  validateAndSanitizeC1Response,
  ValidationError,
  type ValidationViolation,
} from "./validators.ts";

// Slug validation to ensure slug matches report type
function validateSlugMatchesReportType(slug: string, reportType: string, requestId: string): void {
  const slugPrefix = slug.split('-')[0];
  
  // Map of valid prefixes for each report type
  const validPrefixes: Record<string, string[]> = {
    'technology': ['technology', 'tech'],
    'vendor': ['vendor'],
    'practice': ['practice'],
    'comparison': ['comparison', 'compare'],
    'other': ['other']
  };
  
  const allowed = validPrefixes[reportType] || validPrefixes['other'];
  
  if (!allowed.includes(slugPrefix)) {
    console.warn(`[${requestId}] ⚠️ SLUG MISMATCH: Slug prefix "${slugPrefix}" doesn't match report type "${reportType}"`);
    console.warn(`[${requestId}] Expected one of: ${allowed.join(', ')}`);
    console.warn(`[${requestId}] This may indicate an issue with report generation or slug construction`);
  } else {
    console.log(`[${requestId}] ✅ Slug validation passed: "${slugPrefix}" matches report type "${reportType}"`);
  }
}

// Section templates for chunked generation (8-10 smaller sections = 500-600 words each)

// Helper: Detect number of vendors in comparison report subject
function detectVendorCount(subject: string): number {
  // Count "vs" separators to determine vendor count
  const vsMatches = subject.toLowerCase().split(/\s+vs\.?\s+/).length;
  // Also count comma-separated items
  const commaItems = subject.split(',').length;
  // Return the higher count (some subjects use "A vs B vs C", others use "A, B, C")
  return Math.max(vsMatches, commaItems);
}

// Helper: Get optimized settings for comparison reports based on vendor count
function getComparisonOptimizations(vendorCount: number): {
  timeoutMs: number;
  retries: number;
  chartCount: number;
  useLiteMode: boolean;
} {
  if (vendorCount >= 4) {
    // 4+ vendors: Use lite mode with reduced expectations
    return {
      timeoutMs: 120000,   // 2 minutes (faster timeout)
      retries: 1,          // 1 retry only
      chartCount: 15,      // Fewer charts
      useLiteMode: true
    };
  } else if (vendorCount >= 3) {
    // 3 vendors: Slightly reduced
    return {
      timeoutMs: 150000,   // 2.5 minutes
      retries: 1,
      chartCount: 20,
      useLiteMode: false
    };
  }
  // Default for 2 vendors
  return {
    timeoutMs: 180000,    // 3 minutes
    retries: 2,
    chartCount: 25,
    useLiteMode: false
  };
}

// Calculate smart chart count based on report type and content
function calculateSmartChartCount(
  reportType: string | null,
  maxDetailLevel: any,
  sectionCount: number,
  subject?: string
): number {
  // For comparison reports, check vendor count
  if (reportType === 'comparison' && subject) {
    const vendorCount = detectVendorCount(subject);
    const optimizations = getComparisonOptimizations(vendorCount);
    return optimizations.chartCount;
  }
  
  // Base chart count per section based on report type
  const baseChartsPerSection: Record<string, number> = {
    'vendor': 3.5,        // More architecture diagrams
    'technology': 3.8,    // Technical charts, benchmarks
    'practice': 3.2,      // Process flows, maturity models
    'comparison': 4.0,    // Side-by-side comparisons
    'default': 3.3
  };

  const chartsPerSection = baseChartsPerSection[reportType || 'default'] || baseChartsPerSection.default;
  
  // Calculate base count
  let totalCharts = Math.ceil(sectionCount * chartsPerSection);
  
  // Adjust for detail level
  if (maxDetailLevel?.chartCount === 'maximum') {
    totalCharts = Math.ceil(totalCharts * 1.3); // 30% more charts
  } else if (maxDetailLevel?.chartCount === 'minimum') {
    totalCharts = Math.ceil(totalCharts * 0.7); // 30% fewer charts
  }
  
  // Reasonable bounds
  return Math.max(10, Math.min(50, totalCharts));
}

// Smart retry logic helper
function shouldRetryError(statusCode: number | null, isTimeout: boolean, attempt: number, maxRetries: number): boolean {
  // Don't retry on last attempt
  if (attempt > maxRetries) return false;
  
  // Retry timeouts once with extended timeout
  if (isTimeout && attempt === 1) return true;
  
  // No status code means network error - retry
  if (!statusCode) return true;
  
  // Retry 5xx errors (server errors)
  if (statusCode >= 500 && statusCode < 600) return true;
  
  // Retry 429 (rate limit)
  if (statusCode === 429) return true;
  
  // Don't retry 4xx errors (client errors)
  if (statusCode >= 400 && statusCode < 500) return false;
  
  return false;
}

// Calculate backoff time based on error type
function getBackoffMs(statusCode: number | null, isTimeout: boolean, attempt: number): number {
  // Rate limit - wait longer (60 seconds)
  if (statusCode === 429) return 60000;
  
  // Timeout - double the timeout for next attempt
  if (isTimeout && attempt === 1) return 2000;
  
  // Server errors - exponential backoff (max 10 seconds)
  return Math.min(1000 * Math.pow(2, attempt - 1), 10000);
}

// Timeout wrapper for API calls with smart retry logic
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = 180000, // 3 minutes default (reduced to stay under edge function limit)
  requestId: string = 'unknown',
  retries: number = 2
): Promise<Response> {
  let lastError: Error | null = null;
  let lastStatusCode: number | null = null;
  let currentTimeout = timeoutMs;
  
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), currentTimeout);
      
      console.log(`[${requestId}] 🚀 API call attempt ${attempt}/${retries + 1} (timeout: ${currentTimeout / 1000}s)`);
      
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      // Check if response indicates an error
      if (!response.ok) {
        const statusCode = response.status;
        lastStatusCode = statusCode;
        
        // Try to get error details from response
        let errorMessage = `HTTP ${statusCode}`;
        try {
          const errorBody = await response.text();
          const truncatedError = errorBody.substring(0, 200);
          errorMessage = `HTTP ${statusCode}: ${truncatedError}`;
        } catch (e) {
          // Ignore error reading body
        }
        
        console.error(`[${requestId}] ❌ API returned error status ${statusCode} on attempt ${attempt}/${retries + 1}`);
        
        // Determine if we should retry
        if (shouldRetryError(statusCode, false, attempt, retries)) {
          const backoffMs = getBackoffMs(statusCode, false, attempt);
          const reason = statusCode === 429 ? 'Rate limit' : 
                        statusCode >= 500 ? 'Server error' : 'Error';
          console.log(`[${requestId}] ⏳ ${reason} - Retrying in ${backoffMs / 1000}s...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
          continue;
        } else {
          // Don't retry - throw immediately
          throw new Error(errorMessage);
        }
      }
      
      console.log(`[${requestId}] ✅ API call successful (status ${response.status}, attempt ${attempt})`);
      return response;
      
    } catch (error) {
      const isTimeout = error.name === 'AbortError' || error.message?.includes('aborted');
      const isNetworkError = error.message?.includes('fetch') || error.message?.includes('network');
      const errorType = isTimeout ? 'TIMEOUT' : isNetworkError ? 'NETWORK_ERROR' : 'ERROR';
      
      console.error(`[${requestId}] ❌ API ${errorType} on attempt ${attempt}/${retries + 1}:`, error.message);
      lastError = error as Error;
      
      // Check if we should retry
      if (shouldRetryError(lastStatusCode, isTimeout, attempt, retries)) {
        const backoffMs = getBackoffMs(lastStatusCode, isTimeout, attempt);
        
        // Extend timeout for next attempt if this was a timeout
        if (isTimeout && attempt === 1) {
          currentTimeout = timeoutMs * 2;
          console.log(`[${requestId}] ⏰ Timeout detected - extending timeout to ${currentTimeout / 1000}s for next attempt`);
        }
        
        console.log(`[${requestId}] ⏳ ${errorType} - Retrying in ${backoffMs / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      } else if (attempt <= retries) {
        // This shouldn't happen with our logic, but handle it anyway
        const backoffMs = getBackoffMs(lastStatusCode, isTimeout, attempt);
        console.log(`[${requestId}] ⏳ Retrying in ${backoffMs / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
  }
  
  // All retries exhausted
  const statusInfo = lastStatusCode ? ` (HTTP ${lastStatusCode})` : '';
  throw new Error(`API call failed after ${retries + 1} attempts${statusInfo}: ${lastError?.message || 'Unknown error'}`);
}

// Hybrid AI generation: GPT-5 for content + Claude for charts
interface HybridGenerationOptions {
  requestId: string;
  subject: string;
  report_type: string;
  expectedChartCount: number;
  userMessage: string;
  controlFrame: Record<string, unknown> | null;
  detailLevel?: string;
}

// OpenAI API configuration - GPT-5.2 flagship (fastest, smartest)
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_MODEL = 'gpt-5.2'; // GPT-5.2 flagship - faster + smarter than gpt-5-2025-08-07
const OPENAI_TIMEOUT_MS = 90000; // 90s timeout for primary (increased from 60s)

// Google Gemini API configuration (primary fallback) - FIXED model name
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const GEMINI_TIMEOUT_MS = 60000; // 60s timeout for fallback 1 (reduced from 90s)

// Perplexity timeout
const PERPLEXITY_TIMEOUT_MS = 120000; // 120s timeout for fallback 2

// JSON repair utility to fix common malformed JSON issues from AI providers
function repairJSON(jsonString: string): string {
  let repaired = jsonString.trim();
  
  // Remove trailing commas before ] or }
  repaired = repaired.replace(/,(\s*[\]}])/g, '$1');
  
  // Remove any text before the first { or [
  const firstBrace = repaired.indexOf('{');
  const firstBracket = repaired.indexOf('[');
  const startIndex = firstBrace >= 0 && (firstBracket < 0 || firstBrace < firstBracket) ? firstBrace : firstBracket;
  if (startIndex > 0) {
    repaired = repaired.substring(startIndex);
  }
  
  // Try to close unterminated strings (count unescaped quotes)
  const quoteMatches = repaired.match(/(?<!\\)"/g) || [];
  if (quoteMatches.length % 2 !== 0) {
    // Find the last quote and add a closing one if needed
    repaired += '"';
  }
  
  // Balance brackets and braces
  const openBraces = (repaired.match(/{/g) || []).length;
  const closeBraces = (repaired.match(/}/g) || []).length;
  const openBrackets = (repaired.match(/\[/g) || []).length;
  const closeBrackets = (repaired.match(/]/g) || []).length;
  
  // Add missing closing braces/brackets
  for (let i = 0; i < openBrackets - closeBrackets; i++) {
    repaired += ']';
  }
  for (let i = 0; i < openBraces - closeBraces; i++) {
    repaired += '}';
  }
  
  return repaired;
}

// Safe JSON parse with repair fallback
function safeJSONParse(jsonString: string, requestId: string): any {
  try {
    return JSON.parse(jsonString);
  } catch (firstError) {
    console.warn(`[${requestId}] ⚠️ Initial JSON parse failed, attempting repair...`);
    try {
      const repaired = repairJSON(jsonString);
      const result = JSON.parse(repaired);
      console.log(`[${requestId}] ✅ JSON repair succeeded`);
      return result;
    } catch (repairError) {
      console.error(`[${requestId}] ❌ JSON repair also failed:`, repairError);
      throw firstError; // Throw original error for better debugging
    }
  }
}

// Helper: Generate content using Google Gemini Direct API as primary fallback
async function generateWithGeminiDirect(
  requestId: string,
  systemPrompt: string,
  userMessage: string,
  timeoutMs: number = 90000
): Promise<string> {
  const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  
  console.log(`[${requestId}] 🔄 [FALLBACK 1] Calling Google Gemini Direct API...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms`);
  
  const startTime = Date.now();
  
  // Gemini uses a different payload format
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\n${userMessage}` }]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: 16384
    }
  };
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] 📥 Gemini response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Gemini error response: ${errorText.slice(0, 500)}`);
      throw new Error(`Gemini error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json();
    
    // Gemini response structure is different
    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      console.error(`[${requestId}] ❌ Invalid Gemini response structure:`, JSON.stringify(data).slice(0, 500));
      throw new Error('Invalid Gemini response structure');
    }
    
    const content = data.candidates[0].content.parts[0].text;
    
    console.log(`[${requestId}] ✅ [FALLBACK 1] Gemini Direct succeeded in ${(duration/1000).toFixed(1)}s`);
    return content;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Gemini timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}

// Helper: Generate content using Perplexity Sonar Pro as secondary fallback
async function generateWithPerplexity(
  requestId: string,
  systemPrompt: string,
  userMessage: string,
  timeoutMs: number = 120000
): Promise<string> {
  const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
  if (!PERPLEXITY_API_KEY) {
    throw new Error('PERPLEXITY_API_KEY is not configured');
  }
  
  console.log(`[${requestId}] 🔄 [FALLBACK 2] Calling Perplexity Sonar Pro...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms`);
  
  const startTime = Date.now();
  
  // Perplexity uses a simplified prompt since it has web grounding
  const payload = {
    model: 'sonar-pro',
    messages: [
      { role: 'system', content: systemPrompt + '\n\nIMPORTANT: You MUST respond with valid JSON only. No markdown, no code blocks, just raw JSON.' },
      { role: 'user', content: userMessage }
    ]
  };
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] 📥 Perplexity response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Perplexity error response: ${errorText.slice(0, 500)}`);
      throw new Error(`Perplexity error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json();
    if (!data.choices?.[0]?.message?.content) {
      console.error(`[${requestId}] ❌ Invalid Perplexity response structure:`, JSON.stringify(data).slice(0, 500));
      throw new Error('Invalid Perplexity response structure');
    }
    
    let content = data.choices[0].message.content;
    
    // Clean up potential markdown code blocks from Perplexity
    content = content.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
    content = content.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
    
    console.log(`[${requestId}] ✅ [FALLBACK 2] Perplexity succeeded in ${(duration/1000).toFixed(1)}s`);
    return content;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Perplexity timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}

// Generate charts using OpenAI GPT-4o
async function generateChartsWithOpenAI(
  requestId: string,
  subject: string,
  contentSummary: string,
  chartSystemPrompt: string,
  chartUserMessage: string
): Promise<any[]> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const chartPayload = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: chartSystemPrompt },
      { role: 'user', content: chartUserMessage }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: 4096
  };
  
  console.log(`[${requestId}] 📊 Calling OpenAI for chart generation...`);
  
  const chartResponse = await fetchWithTimeout(
    OPENAI_API_URL,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chartPayload),
    },
    120000, // 2 minute timeout for charts
    requestId,
    1 // 1 retry = 2 total attempts
  );
  
  if (!chartResponse.ok) {
    const errorText = await chartResponse.text();
    throw new Error(`OpenAI API error ${chartResponse.status}: ${errorText.slice(0, 200)}`);
  }
  
  const chartResponseText = await chartResponse.text();
  const chartData = JSON.parse(chartResponseText);
  
  if (!chartData.choices?.[0]?.message) {
    throw new Error('Invalid OpenAI response structure');
  }
  
  let chartContent = chartData.choices[0].message.content;
  chartContent = cleanupThesysContent(chartContent);
  
  const chartJSON = JSON.parse(chartContent);
  return extractChartsFromResponse(chartJSON);
}

// Helper to cleanup Thesys content
function cleanupThesysContent(content: string): string {
  // Strip <content> tags if present
  content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
  
  // Decode HTML entities (multiple passes)
  let previousContent = '';
  let iterations = 0;
  while (content !== previousContent && iterations < 3) {
    previousContent = content;
    content = content
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&apos;/g, "'");
    iterations++;
  }
  
  return content;
}

// Helper to extract charts from various response formats
function extractChartsFromResponse(chartJSON: any): any[] {
  let charts = [];
  
  console.log('[Build] Extracting charts from response structure:', Object.keys(chartJSON));
  
  if (chartJSON.charts) {
    console.log('[Build] Found charts array with', chartJSON.charts.length, 'items');
    charts = chartJSON.charts;
  } else if (chartJSON.component?.component) {
    console.log('[Build] Found nested component structure');
    const innerComponent = chartJSON.component;
    if (innerComponent.component === 'Card' && Array.isArray(innerComponent.props?.children)) {
      // Extract actual chart components from Card children (skip Header)
      const chartComponents = innerComponent.props.children.filter((child: any) => 
        child.component && child.component !== 'Header'
      );
      console.log('[Build] Extracted', chartComponents.length, 'charts from Card children');
      
      // Wrap each chart back in a Card with its Header if present
      charts = innerComponent.props.children.reduce((acc: any[], child: any, idx: number) => {
        if (child.component === 'Header') {
          // This is a header for the next chart
          return acc;
        }
        
        const header = innerComponent.props.children[idx - 1];
        if (header?.component === 'Header') {
          // Wrap chart with its header
          acc.push({
            component: 'Card',
            props: {
              children: [header, child]
            }
          });
        } else {
          // Just add the chart component
          acc.push(child);
        }
        return acc;
      }, []);
    } else if (Array.isArray(innerComponent)) {
      charts = innerComponent;
    }
  } else if (chartJSON.component === 'Card' && Array.isArray(chartJSON.props?.children)) {
    console.log('[Build] Found Card with children');
    // Keep the full Card structure for each chart
    const children = chartJSON.props.children;
    const chartIndices: number[] = [];
    
    // Find all actual chart components (not Headers)
    children.forEach((child: any, idx: number) => {
      if (child.component && child.component !== 'Header' && 
          ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'].includes(child.component)) {
        chartIndices.push(idx);
      }
    });
    
    // For each chart, create a Card with its preceding Header (if any)
    charts = chartIndices.map((chartIdx) => {
      const header = chartIdx > 0 && children[chartIdx - 1]?.component === 'Header' 
        ? children[chartIdx - 1] 
        : null;
      
      return {
        component: 'Card',
        props: {
          children: header ? [header, children[chartIdx]] : [children[chartIdx]]
        }
      };
    });
    
    console.log('[Build] Extracted', charts.length, 'charts with headers from Card');
  } else if (Array.isArray(chartJSON)) {
    charts = chartJSON;
  }
  
  console.log('[Build] Final extracted chart count:', charts.length);
  return charts;
}

// Single-pass OpenAI generation with inline charts (replaces hybrid GPT-5 + Claude approach)
async function generateWithHybridAI(options: HybridGenerationOptions): Promise<any> {
  const { requestId, subject, report_type, expectedChartCount, userMessage, controlFrame, detailLevel } = options;
  const startTime = Date.now();
  
  console.log(`[${requestId}] 🔄 Starting OpenAI generation with inline charts`);
  
  // Get optimized settings for comparison reports
  const isComparison = report_type === 'comparison';
  const vendorCount = isComparison ? detectVendorCount(subject) : 0;
  const comparisonOpts = isComparison ? getComparisonOptimizations(vendorCount) : null;
  
  if (isComparison) {
    console.log(`[${requestId}] 📊 Comparison report detected: ${vendorCount} vendors`);
    console.log(`[${requestId}] ⚡ Using optimized settings: timeout=${comparisonOpts!.timeoutMs / 1000}s, retries=${comparisonOpts!.retries}, liteMode=${comparisonOpts!.useLiteMode}`);
  }
  
  try {
    // ========== PHASE 1: GPT-5 for Content ==========
    const contentStartTime = Date.now();
    
    // Add content isolation instructions
    const { generateContentIsolationInstructions } = await import('./report-type-validator.ts');
    const isolationInstructions = generateContentIsolationInstructions(subject);
    console.log(`[${requestId}] 🛡️ Added content isolation instructions for subject: "${subject}"`);

    // Define report type focus descriptions
    const reportTypeFocusMap: Record<string, string> = {
      technology: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TECHNOLOGY REPORT FOCUS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Analyze technical capabilities, architecture, performance metrics, implementation 
patterns, ecosystem integration, and strategic adoption recommendations.`,
      
      vendor: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VENDOR ASSESSMENT FOCUS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Evaluate vendor capabilities, competitive positioning, pricing models, 
implementation complexity, support quality, and total cost of ownership.`,
      
      comparison: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPARISON REPORT FOCUS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Compare solutions side-by-side across features, pricing, performance, 
ease of use, support, and strategic fit for different use cases.

REQUIRED STRATEGIC ANALYSIS MODELS FOR COMPARISON REPORTS:
You MUST include these visualisation components in the report:

1. TechFitMap - Position each vendor on a 2x2 grid:
   {
     "component": "TechFitMap",
     "props": {
       "data": [
         {"vendor": "Vendor A", "customer_proof": 75, "execution_strength": 85},
         {"vendor": "Vendor B", "customer_proof": 60, "execution_strength": 70}
       ],
       "xLabel": "Customer Proof",
       "yLabel": "Execution Strength",
       "title": "Technology Fit Analysis"
     }
   }

2. ValueMap - Assess each option's value proposition:
   {
     "component": "ValueMap",
     "props": {
       "data": [
         {"name": "Vendor A", "ease": 70, "impact": 85, "traction": 60},
         {"name": "Vendor B", "ease": 80, "impact": 65, "traction": 45}
       ],
       "title": "Value Assessment Matrix"
     }
   }

3. SocialSentiment - Include community/social analysis:
   {
     "component": "SocialSentimentCard",
     "props": {
       "data": {
         "positive": [{"text": "Great performance...", "upvotes": 45, "sentiment": "positive"}],
         "negative": [{"text": "Pricing concerns...", "upvotes": 23, "sentiment": "negative"}]
       },
       "title": "Community Sentiment Analysis"
     }
   }

⛔ FORBIDDEN CONTENT - DO NOT GENERATE:
- NO fictional case studies or customer stories
- NO invented company names like "RetailSecure UK", "GlobalBank Corp"
- NO made-up implementation timelines or project narratives
- NO fabricated testimonials or quotes
- Stick to FACTUAL vendor comparisons based on real product capabilities`,
      
      practice: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BEST PRACTICE GUIDE FOCUS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Document proven implementation patterns, strategic guidance, common pitfalls, 
optimization strategies, and actionable recommendations.`
    };

    const reportTypeFocus = reportTypeFocusMap[report_type] 
      || 'Comprehensive analysis with strategic recommendations';
    
    // Add lite mode instructions for 4+ vendor comparisons
    const liteModeInstructions = comparisonOpts?.useLiteMode ? `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚡ LITE MODE ACTIVE - ${vendorCount} VENDORS DETECTED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Due to the large number of vendors, generate a streamlined comparison:
- Focus on KEY differences only (top 5-6 differentiators)
- Use summary tables instead of detailed prose
- Maximum 300 words per section (NOT 500)
- Prioritise charts that show ALL vendors together
- Skip redundant analysis - be concise and direct
- Generate ${comparisonOpts.chartCount} charts maximum
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
` : '';
    
    // Use adjusted chart count for comparisons
    const adjustedChartCount = comparisonOpts?.chartCount || expectedChartCount;
    
    const contentSystemPrompt = `You are a technical writing specialist using UK English spelling.
Generate comprehensive ${report_type} report content for "${subject}" with INLINE V2 CHART COMPONENTS.

${reportTypeFocus}
${liteModeInstructions}
${isolationInstructions}

CRITICAL CHART GENERATION REQUIREMENTS:
- Generate ${adjustedChartCount} charts DIRECTLY as V2 components in the content tree
- Use: RadarChartV2, BarChartV2, LineChartV2, PieChartV2
- Place charts naturally throughout sections (NOT at the end)
- DO NOT use placeholder text like {{CHART_PLACEHOLDER}}

CHART FORMAT (insert directly into sections):
{
  "component": "Card",
  "props": {
    "children": [
      {
        "component": "Header",
        "props": {
          "title": "Descriptive Chart Title",
          "subtitle": "What this chart shows"
        }
      },
      {
        "component": "BarChartV2",
        "props": {
          "chartData": {
            "data": {
              "labels": ["Q1 2024", "Q2 2024", "Q3 2024", "Q4 2024"],
              "series": [
                {"category": "Revenue", "values": [100, 150, 200, 250]},
                {"category": "Growth", "values": [80, 120, 180, 220]}
              ]
            }
          }
        }
      }
    ]
  }
}

CHART DATA REQUIREMENTS:
- RadarChartV2: 5-8 axes, 2-3 series with realistic values 0-100
- BarChartV2: 5-10 categories, 1-3 series with business metrics
- LineChartV2: 8-12 time points (quarters/months), 2-3 trend lines
- PieChartV2: 4-8 segments with percentages adding to 100

OTHER COMPONENTS (use as before):
1. **AdoptionCurves** - Generate full adoption analysis data:
   {
     "analysis": {
       "technology": "Technology Name",
       "currentStage": "early_adopters",
       "stageConfidence": 75,
       "maturityScore": 68,
       "adoptionVelocity": "moderate",
       "marketPenetration": 12,
       "indicators": {
         "innovationSignals": ["Signal 1", "Signal 2"],
         "marketSignals": ["Signal 1", "Signal 2"],
         "competitiveSignals": ["Signal 1", "Signal 2"]
       },
       "reasoning": "Detailed reasoning...",
       "dataPoints": {
         "sCurve": [{"stage": "Innovators", "value": 2.5, "year": 2022}],
         "bellCurve": [{"stage": "Innovators", "value": 2.5}]
       }
     }
   }

2. **CostBreakdownCard** - Generate realistic cost data:
   {
     "items": [
       {"label": "Licences", "amount": 25000, "period": "Annual"},
       {"label": "Implementation", "amount": 45000, "period": "One-time"}
     ],
     "total": 135000,
     "currency": "£"
   }

3. **SocialSentimentCard** - Generate realistic social media data:
   {
     "social_sentiment": {
       "positive": [{"text": "User feedback", "upvotes": 47, "subreddit": "r/technology", "permalink": "https://reddit.com/...", "sentiment": "positive"}],
       "negative": [{"text": "User concern", "upvotes": 23, "subreddit": "r/sysadmin", "permalink": "https://reddit.com/...", "sentiment": "negative"}]
     }
   }

- Include detailed analysis, insights, and recommendations
- Include tables, lists, and structured data
- Include MiniCards for KPIs and metrics
- NEVER output placeholder text like "This placeholder will render..."
- ALWAYS generate complete data structures with realistic values

Your output should be comprehensive content with ${expectedChartCount} embedded V2 charts distributed naturally.`;

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const contentMessages = buildThesysMessages(
      contentSystemPrompt,
      controlFrame,
      userMessage
    );
    
    const contentPayload = {
      model: OPENAI_MODEL,
      messages: contentMessages,
      response_format: { type: "json_object" },
      max_completion_tokens: 16384 // GPT-5 uses max_completion_tokens
    };
    
    console.log(`[${requestId}] 📝 Attempting OpenAI GPT-5 for content generation...`);
    
    let contentJSON: any;
    let contentDuration: number;
    let usedFallback = false;
    
    // Try OpenAI first, fallback to Lovable AI (Gemini) if it fails
    try {
      const contentResponse = await fetchWithTimeout(
        OPENAI_API_URL,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(contentPayload),
        },
        OPENAI_TIMEOUT_MS, // Use configured timeout constant
        requestId,
        0 // No retries - go straight to Gemini fallback
      );
      
      if (!contentResponse.ok) {
        const errorText = await contentResponse.text();
        console.error(`[${requestId}] ❌ OpenAI API error (${contentResponse.status}):`, errorText);
        throw new Error(`OpenAI content generation failed: ${contentResponse.status} - ${errorText.slice(0, 200)}`);
      }
      
      const responseText = await contentResponse.text();
      console.log(`[${requestId}] OpenAI raw response (first 500 chars):`, responseText.substring(0, 500));
      
      const contentData = JSON.parse(responseText);
      
      if (!contentData.choices?.[0]?.message) {
        throw new Error('Invalid response structure from OpenAI');
      }
      
      let content = contentData.choices[0].message.content;
      content = cleanupThesysContent(content);
      
      contentJSON = JSON.parse(content);
      contentDuration = Date.now() - contentStartTime;
      
      console.log(`[${requestId}] ✅ OpenAI content generation complete (${(contentDuration / 1000).toFixed(1)}s)`);
      
    } catch (openaiError) {
      // OpenAI failed - try Google Gemini Direct as primary fallback
      console.warn(`[${requestId}] ⚠️ [PRIMARY] OpenAI failed: ${openaiError.message}`);
      console.log(`[${requestId}] 🔄 [FALLBACK CHAIN] OpenAI (60s) -> Gemini Direct (90s) -> Perplexity (120s)`);
      
      usedFallback = true;
      const fallbackStartTime = Date.now();
      
      try {
        console.log(`[${requestId}] 🔄 [FALLBACK 1/2] Trying Google Gemini Direct API...`);
        const fallbackContent = await generateWithGeminiDirect(
          requestId,
          contentSystemPrompt,
          userMessage,
          GEMINI_TIMEOUT_MS
        );
        
        let cleanedContent = cleanupThesysContent(fallbackContent);
        contentJSON = safeJSONParse(cleanedContent, requestId);
        contentDuration = Date.now() - fallbackStartTime;
        
        console.log(`[${requestId}] ✅ [FALLBACK 1] Gemini Direct succeeded in ${(contentDuration / 1000).toFixed(1)}s`);
      } catch (geminiError) {
        // Gemini failed - try Perplexity as final fallback
        console.warn(`[${requestId}] ⚠️ [FALLBACK 1] Gemini Direct failed: ${geminiError.message}`);
        console.log(`[${requestId}] 🔄 [FALLBACK 2/2] Trying Perplexity Sonar Pro...`);
        
        try {
          const perplexityStartTime = Date.now();
          const perplexityContent = await generateWithPerplexity(
            requestId,
            contentSystemPrompt,
            userMessage,
            PERPLEXITY_TIMEOUT_MS
          );
          
          let cleanedContent = cleanupThesysContent(perplexityContent);
          contentJSON = safeJSONParse(cleanedContent, requestId);
          contentDuration = Date.now() - perplexityStartTime;
          
          console.log(`[${requestId}] ✅ [FALLBACK 2] Perplexity succeeded in ${(contentDuration / 1000).toFixed(1)}s`);
        } catch (perplexityError) {
          // All three providers failed
          console.error(`[${requestId}] ❌ ALL PROVIDERS FAILED:`);
          console.error(`[${requestId}]   - OpenAI (60s): ${openaiError.message}`);
          console.error(`[${requestId}]   - Gemini Direct (90s): ${geminiError.message}`);
          console.error(`[${requestId}]   - Perplexity (120s): ${perplexityError.message}`);
          throw new Error(`All AI providers failed. OpenAI: ${openaiError.message}. Gemini: ${geminiError.message}. Perplexity: ${perplexityError.message}`);
        }
      }
    }
    
    if (usedFallback) {
      console.log(`[${requestId}] ℹ️ Report generated using fallback provider (Gemini Direct or Perplexity)`);
    }
    
    console.log(`[${requestId}] ✅ OpenAI content generation complete (${(contentDuration / 1000).toFixed(1)}s)`);
    
    // ========== VALIDATION: Check Chart Generation ==========
    const chartCount = countV2Charts(contentJSON);
    const placeholderCount = countPlaceholders(contentJSON);
    
    console.log(`[${requestId}] 📊 Chart Validation:`);
    console.log(`[${requestId}]   - V2 Charts generated: ${chartCount}`);
    console.log(`[${requestId}]   - Placeholders remaining: ${placeholderCount}`);
    console.log(`[${requestId}]   - Expected charts: ${expectedChartCount}`);
    
    if (placeholderCount > 0) {
      console.warn(`[${requestId}] ⚠️ WARNING: ${placeholderCount} placeholders remain in content`);
      const placeholders = findAllPlaceholders(contentJSON);
      placeholders.forEach(p => {
        console.warn(`[${requestId}]   - Unresolved: ${p.type} "${p.title}"`);
      });
    }
    
    if (chartCount < expectedChartCount * 0.5) {
      console.warn(`[${requestId}] ⚠️ Low chart count: ${chartCount}/${expectedChartCount} (< 50%)`);
    }
    
    const hasCharts = chartCount > 0;
    const hasPlaceholders = placeholderCount > 0;
    const chartGenerationFailed = placeholderCount > 0 || chartCount === 0;
    
    console.log(`[${requestId}] 📝 Database flags: has_v2_charts=${hasCharts}, has_placeholders=${hasPlaceholders}, chart_generation_failed=${chartGenerationFailed}`);
    
    // ========== PHASE 2: Generate Missing Charts if Needed ==========
    let processedContent = contentJSON;
    
    if (placeholderCount > 0 || chartCount === 0) {
      console.log(`[${requestId}] 📊 Generating charts to replace ${placeholderCount} placeholders...`);
      
      try {
        // Build a summary of the content for chart generation context
        const contentSummary = JSON.stringify(contentJSON).substring(0, 2000);
        
        // Build chart generation prompt that matches the placeholders
        const placeholders = findAllPlaceholders(contentJSON);
        const chartRequests = placeholders.map(p => 
          `${p.type}: "${p.title}"`
        ).join('\n');
        
        const chartSystemPrompt = `You are a data visualization specialist generating ${report_type} charts.
Generate ${placeholderCount || expectedChartCount} charts as V2 components to match the following requirements:

${chartRequests || `Generate ${expectedChartCount} relevant charts for a ${report_type} report about "${subject}"`}

CRITICAL REQUIREMENTS:
- Output a JSON object with a "charts" array
- Each chart must be a complete V2 component: RadarChartV2, BarChartV2, LineChartV2, PieChartV2, AreaChartV2
- Each chart should be wrapped in a Card with a Header
- Use realistic data with proper labels and series
- Match chart types to the placeholder types where possible

CHART FORMAT:
{
  "charts": [
    {
      "component": "Card",
      "props": {
        "children": [
          {
            "component": "Header",
            "props": {
              "title": "Chart Title",
              "subtitle": "What this shows"
            }
          },
          {
            "component": "BarChartV2",
            "props": {
              "chartData": {
                "data": {
                  "labels": ["Q1", "Q2", "Q3", "Q4"],
                  "series": [
                    {"category": "Metric", "values": [100, 150, 200, 250]}
                  ]
                }
              }
            }
          }
        ]
      }
    }
  ]
}`;

        const chartUserMessage = `Generate ${placeholderCount || expectedChartCount} charts for this ${report_type} report about "${subject}".

Content context: ${contentSummary}

Requirements:
${chartRequests || 'Generate relevant charts based on the report type and subject'}`;

        const charts = await generateChartsWithOpenAI(
          requestId,
          subject,
          contentSummary,
          chartSystemPrompt,
          chartUserMessage
        );
        
        console.log(`[${requestId}] ✅ Generated ${charts.length} charts`);
        
        if (charts.length > 0) {
          // Merge charts into content
          const explanations = new Map<string, string>();
          processedContent = mergeContentAndCharts(contentJSON, charts, explanations);
          console.log(`[${requestId}] ✅ Charts merged into content`);
        } else {
          console.warn(`[${requestId}] ⚠️ No charts generated, using content as-is`);
        }
      } catch (chartError) {
        console.error(`[${requestId}] ❌ Chart generation failed:`, chartError.message);
        console.warn(`[${requestId}] ⚠️ Continuing without charts`);
        processedContent = contentJSON;
      }
    } else {
      console.log(`[${requestId}] ✅ Content already has ${chartCount} V2 charts, no additional generation needed`);
      processedContent = contentJSON;
    }
    
    const finalContent = processAdoptionCurvesData(processedContent);
    
    const totalDuration = Date.now() - startTime;
    console.log(`[${requestId}] ✅ Hybrid generation complete (${(totalDuration / 1000).toFixed(1)}s)`);
    
    return finalContent;
    
  } catch (error) {
    const totalDuration = Date.now() - startTime;
    console.error(`[${requestId}] ❌ Hybrid generation failed after ${(totalDuration / 1000).toFixed(1)}s:`, error.message);
    throw error;
  }
}

// Helper: Count V2 chart components in content
function countV2Charts(obj: any): number {
  if (!obj || typeof obj !== 'object') return 0;
  
  const chartComponents = ['RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2', 'AreaChartV2'];
  let count = 0;
  
  if (obj.component && chartComponents.includes(obj.component)) {
    count++;
  }
  
  if (Array.isArray(obj)) {
    for (const item of obj) {
      count += countV2Charts(item);
    }
  } else {
    for (const value of Object.values(obj)) {
      count += countV2Charts(value);
    }
  }
  
  return count;
}

// Helper: Count placeholder text in content
function countPlaceholders(obj: any): number {
  if (!obj || typeof obj !== 'object') return 0;
  
  if (typeof obj === 'string') {
    const matches = obj.match(/\{\{CHART_PLACEHOLDER:[^}]+\}\}/g);
    return matches ? matches.length : 0;
  }
  
  let count = 0;
  
  if (Array.isArray(obj)) {
    for (const item of obj) {
      count += countPlaceholders(item);
    }
  } else {
    for (const value of Object.values(obj)) {
      count += countPlaceholders(value);
    }
  }
  
  return count;
}

function validateChartGeneration(content: any): boolean {
  if (!content) return false;
  
  const chartComponents = ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'];
  
  const findCharts = (obj: any): number => {
    if (!obj || typeof obj !== 'object') return 0;
    
    let count = 0;
    
    if (obj.component && chartComponents.includes(obj.component)) {
      count++;
    }
    
    if (Array.isArray(obj)) {
      for (const item of obj) {
        count += findCharts(item);
      }
    } else {
      for (const key in obj) {
        count += findCharts(obj[key]);
      }
    }
    
    return count;
  };
  
  const chartCount = findCharts(content);
  console.log(`Chart validation: found ${chartCount} chart components`);
  
  // Require at least 5 charts for validation to pass
  return chartCount >= 5;
}

async function retryChartGeneration(options: {
  requestId: string;
  subject: string;
  contentData: any;
  placeholders?: Array<{ placeholder: string; type: string; title: string; path: string[] }>;
}): Promise<{ charts: any[] }> {
  const { requestId, subject, contentData, placeholders = [] } = options;
  
  const contentSummary = JSON.stringify(contentData, null, 2).slice(0, 15000);
  
  const targetCount = placeholders.length || 10;
  const requiredChartsList = placeholders.length > 0
    ? placeholders.map((p, i) => `${i + 1}. ${p.type}: "${p.title}"`).join('\n')
    : 'Generate 10 diverse charts';
  
  const retrySystemPrompt = `You are a data visualization expert. Your ONLY task is to generate EXACTLY ${targetCount} VISUAL CHARTS.

CRITICAL: Generate COMPLETE Card components with charts inside. DO NOT generate text, tables, or lists.

${placeholders.length > 0 ? `YOU MUST generate these EXACT charts with these EXACT titles:\n${requiredChartsList}` : ''}

REQUIRED OUTPUT (exactly ${targetCount} charts):
{
  "charts": [
    {
      "component": "Card",
      "props": {
        "children": [
          {"component": "Header", "props": {"title": "${placeholders.length > 0 ? 'EXACT TITLE FROM LIST ABOVE' : 'Chart Title'}", "subtitle": "Description"}},
          {"component": "RadarChart", "props": {"chartData": {"data": {"labels": [...], "series": [...]}}}}
        ]
      }
    },
    ... ${targetCount - 1} more charts ...
  ]
}

${placeholders.length === 0 ? `CHART DISTRIBUTION:
- 3 RadarChart (capabilities, features, performance)
- 3 BarChart (pricing, comparison, distribution)
- 2 LineChart (trends, growth)
- 2 PieChart (market share, segments)` : ''}

Generate realistic business data. Return ONLY the JSON structure above.`;

  const retryUserMessage = `Generate exactly ${targetCount} visual charts for: ${subject}

Use this content for data extraction:
${contentSummary}

${placeholders.length > 0 ? `YOU MUST generate these exact charts:\n${requiredChartsList}` : ''}

Return format: {"charts": [chart1, chart2, ..., chart${targetCount}]}`;

  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.error(`[${requestId}] OPENAI_API_KEY not configured for chart retry`);
    return { charts: [] };
  }

  const retryPayload = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: retrySystemPrompt },
      { role: 'user', content: retryUserMessage }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: 8192
  };

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(retryPayload),
    });

    if (!response.ok) {
      console.error(`[${requestId}] Chart retry failed: ${response.status}`);
      return { charts: [] };
    }

    const responseText = await response.text();
    const data = JSON.parse(responseText);
    
    let content = data.choices[0].message.content;
    content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
    content = content.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    
    const chartJSON = JSON.parse(content);
    
    if (chartJSON.charts && Array.isArray(chartJSON.charts)) {
      console.log(`[${requestId}] ✅ Retry generated ${chartJSON.charts.length} charts`);
      return { charts: chartJSON.charts };
    }
    
    return { charts: [] };
  } catch (error) {
    console.error(`[${requestId}] Chart retry error:`, error);
    return { charts: [] };
  }
}

function processAdoptionCurvesData(content: any): any {
  if (!content) return content;
  
  console.log('[AdoptionCurves] Processing content for adoption data...');
  
  const processChildren = (children: any[]): any[] => {
    const processed: any[] = [];
    
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      
      // Check if this is a TextContent with AdoptionCurves data or placeholder
      if (child.component === 'TextContent' && child.props?.textMarkdown) {
        const text = child.props.textMarkdown;
        
        // Check for placeholder AND try to extract JSON from same or next node
        if (text.includes('{{CHART_PLACEHOLDER:Custom:AdoptionCurves') || text.includes('{{CHART_PLACEHOLDER:AdoptionCurves:')) {
          console.log('[AdoptionCurves] Found placeholder, looking for JSON data...');
          
          let jsonData = null;
          
          // Strategy 1: Check if JSON is in the same TextContent (after placeholder)
          const afterPlaceholder = text.split(/\{\{CHART_PLACEHOLDER:[^}]+\}\}/)[1];
          if (afterPlaceholder?.includes('"analysis"') || afterPlaceholder?.includes('"technology"')) {
            try {
              const jsonMatch = afterPlaceholder.match(/\{[\s\S]*?"analysis"[\s\S]*?\}/);
              if (jsonMatch) {
                jsonData = JSON.parse(jsonMatch[0]);
                console.log('[AdoptionCurves] ✅ Found JSON in same node as placeholder');
              }
            } catch (e) {
              console.warn('[AdoptionCurves] Failed to parse JSON from same node');
            }
          }
          
          // Strategy 2: Check next sibling for JSON
          if (!jsonData && i + 1 < children.length) {
            const nextChild = children[i + 1];
            if (nextChild.component === 'TextContent' && nextChild.props?.textMarkdown) {
              const nextText = nextChild.props.textMarkdown;
              if (nextText.includes('"analysis"') || nextText.includes('"technology"')) {
                try {
                  const jsonMatch = nextText.match(/\{[\s\S]*?"analysis"[\s\S]*?\}/);
                  if (jsonMatch) {
                    jsonData = JSON.parse(jsonMatch[0]);
                    console.log('[AdoptionCurves] ✅ Found JSON in next sibling');
                    i++; // Skip next node since we consumed it
                  }
                } catch (e) {
                  console.warn('[AdoptionCurves] Failed to parse JSON from next node');
                }
              }
            }
          }
          
          // If we found valid JSON, replace placeholder with component
          if (jsonData?.analysis?.technology || jsonData?.technology) {
            console.log('[AdoptionCurves] ✅ Replacing placeholder with AdoptionCurves component');
            processed.push({
              component: 'AdoptionCurves',
              props: jsonData
            });
            continue;
          } else {
            console.warn('[AdoptionCurves] ❌ No valid JSON found, keeping placeholder for manual review');
            processed.push(child);
            continue;
          }
        }
        
        // Look for AdoptionCurves JSON payload (various formats)
        const hasAdoptionData = 
          text.includes('AdoptionCurves payload') ||
          text.includes('"analysis":') ||
          text.includes('"technology":') ||
          (text.includes('{') && text.includes('stages') && text.includes('current_stage'));
        
        if (hasAdoptionData) {
          console.log('[AdoptionCurves] Found potential adoption data in TextContent');
          try {
            let jsonData;
            
            // Strategy 1: Extract from markdown code fence
            const jsonMatch = text.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
            if (jsonMatch) {
              console.log('[AdoptionCurves] Extracting from markdown code fence');
              jsonData = JSON.parse(jsonMatch[1]);
            } else if (text.trim().startsWith('{')) {
              // Strategy 2: Try to parse the entire text as JSON (for raw JSON)
              console.log('[AdoptionCurves] Attempting to parse as raw JSON');
              jsonData = JSON.parse(text.trim());
            } else {
              // Strategy 3: Extract JSON from mixed text
              const jsonExtract = text.match(/\{[\s\S]*"analysis"[\s\S]*\}/);
              if (jsonExtract) {
                console.log('[AdoptionCurves] Extracting JSON from mixed text');
                jsonData = JSON.parse(jsonExtract[0]);
              }
            }
            
            if (!jsonData) {
              console.warn('[AdoptionCurves] Could not extract JSON data');
              processed.push(child);
              continue;
            }
            
            // Validate structure - support both direct and nested formats
            const hasValidStructure = 
              (jsonData.analysis && jsonData.analysis.technology) || // Standard format
              (jsonData.technology && jsonData.stages); // Direct format
            
            if (hasValidStructure) {
              console.log('[AdoptionCurves] ✅ Valid structure found, converting to component');
              
              // Replace TextContent with AdoptionCurves component
              processed.push({
                component: 'AdoptionCurves',
                props: jsonData
              });
              continue;
            } else {
              console.warn('[AdoptionCurves] Invalid structure:', Object.keys(jsonData));
            }
          } catch (e) {
            console.warn('[AdoptionCurves] Failed to parse JSON:', e.message);
          }
        }
      }
      
      // Recursively process children
      if (child.props?.children && Array.isArray(child.props.children)) {
        processed.push({
          ...child,
          props: {
            ...child.props,
            children: processChildren(child.props.children)
          }
        });
      } else {
        processed.push(child);
      }
    }
    
    return processed;
  };
  
  // Handle nested component structure
  const actualContent = content.component || content;
  
  if (actualContent.component === 'Card' && Array.isArray(actualContent.props?.children)) {
    const processedChildren = processChildren(actualContent.props.children);
    
    if (content.component) {
      return {
        component: {
          ...actualContent,
          props: {
            ...actualContent.props,
            children: processedChildren
          }
        }
      };
    }
    
    return {
      ...actualContent,
      props: {
        ...actualContent.props,
        children: processedChildren
      }
    };
  }
  
  return content;
}

async function generateChartExplanations(
  requestId: string,
  subject: string,
  charts: any[]
): Promise<Map<string, string>> {
  const explanations = new Map<string, string>();
  
  const systemPrompt = `You are a technical writing specialist using UK English spelling. Generate concise, professional 2-3 sentence explanations for data visualisations.
  
Format: Brief context sentence + what the chart shows + why it matters.
Example: "Cost structures vary significantly across deployment models. This comparison shows pricing tiers and feature availability at each level. Understanding these differences helps optimise budget allocation."`;

  const userPrompt = `Subject: ${subject}

Generate a 2-3 sentence explanation for each of these charts:
${charts.map((c: any, i: number) => {
  const chartType = c.component === 'Card' 
    ? c.props?.children?.find((ch: any) => ['RadarChart', 'BarChart', 'LineChart', 'PieChart'].includes(ch.component))?.component 
    : c.component;
  const title = c.props?.title || c.props?.children?.[0]?.props?.title || `Chart ${i + 1}`;
  return `${i + 1}. ${chartType}: ${title}`;
}).join('\n')}

Return JSON: {"explanations": ["text1", "text2", ...]}`;

  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.error(`[${requestId}] OPENAI_API_KEY not configured for chart explanations`);
    return explanations;
  }

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2048
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const content = JSON.parse(data.choices[0].message.content);
      charts.forEach((chart, i) => {
        const chartId = `chart-${i}`;
        explanations.set(chartId, content.explanations[i] || '');
      });
    }
  } catch (error) {
    console.error(`[${requestId}] Failed to generate chart explanations:`, error);
  }

  return explanations;
}

// Helper: Extract all placeholders from any object structure
function findAllPlaceholders(obj: any, path: string[] = []): Array<{ placeholder: string; type: string; title: string; path: string[] }> {
  const placeholders: Array<{ placeholder: string; type: string; title: string; path: string[] }> = [];
  const placeholderRegex = /\{\{CHART_PLACEHOLDER:([^:]+):([^}]+)\}\}/g;
  
  if (!obj || typeof obj !== 'object') {
    if (typeof obj === 'string') {
      let match;
      while ((match = placeholderRegex.exec(obj)) !== null) {
        placeholders.push({
          placeholder: match[0],
          type: match[1].trim(),
          title: match[2].trim(),
          path: [...path]
        });
      }
    }
    return placeholders;
  }
  
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      placeholders.push(...findAllPlaceholders(item, [...path, `[${index}]`]));
    });
    return placeholders;
  }
  
  // Scan all properties
  for (const [key, value] of Object.entries(obj)) {
    placeholders.push(...findAllPlaceholders(value, [...path, key]));
  }
  
  return placeholders;
}

// Helper: Normalize chart type names
function normalizeChartType(type: string): string {
  if (!type) return '';
  
  // More aggressive normalization to handle V2 variants
  const normalized = type.toLowerCase()
    .replace(/chartv2$/i, '')  // Remove V2 suffix first: RadarChartV2 -> Radar
    .replace(/chart$/i, '')    // Then remove Chart: Radar
    .trim();
    
  // Map common variants to canonical forms
  const typeMap: Record<string, string> = {
    'radar': 'radar',
    'bar': 'bar',
    'line': 'line',
    'pie': 'pie',
    'area': 'area',
    'scatter': 'scatter',
  };
  
  return typeMap[normalized] || normalized;
}

// Helper: Extract keywords from title
function extractKeywords(title: string): string[] {
  return title.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2);
}

// Helper: Match chart to placeholder with scoring
function matchChartToPlaceholder(
  placeholder: { type: string; title: string },
  chart: any
): number {
  let score = 0;
  
  // Extract chart info - handle Card wrapper
  let chartType = chart.component || chart.type || '';
  let chartTitle = chart.props?.title || chart.title || '';
  
  // If it's a Card, look inside for the actual chart
  if (chartType === 'Card' && chart.props?.children) {
    const children = Array.isArray(chart.props.children) ? chart.props.children : [chart.props.children];
    
    // Find Header for title
    const header = children.find((c: any) => c.component === 'Header');
    if (header?.props?.title) {
      chartTitle = header.props.title;
    }
    
    // Find actual chart component
    const chartChild = children.find((c: any) => 
      ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'].includes(c.component)
    );
    if (chartChild) {
      chartType = chartChild.component;
    }
  }
  
  console.log(`[Build] Matching placeholder "${placeholder.type}:${placeholder.title}" to chart "${chartType}:${chartTitle}"`);
  
  // Type matching - Give 70 points for exact or family match (radar = radarv2)
  const normalizedPlaceholderType = normalizeChartType(placeholder.type);
  const normalizedChartType = normalizeChartType(chartType);
  
  if (normalizedPlaceholderType && normalizedChartType && 
      normalizedPlaceholderType === normalizedChartType) {
    score += 70;
    console.log(`[Build]   Type match: +70 (${placeholder.type} = ${chartType})`);
  }
  
  // Title exact match (60 points)
  if (chartTitle.toLowerCase() === placeholder.title.toLowerCase()) {
    score += 60;
    console.log(`[Build]   Exact title match: +60`);
    return score; // Perfect match (130 total)
  }
  
  // Title fuzzy match with keyword overlap (up to 50 points, increased from 40)
  const placeholderKeywords = extractKeywords(placeholder.title);
  const chartKeywords = extractKeywords(chartTitle);
  
  if (placeholderKeywords.length > 0 && chartKeywords.length > 0) {
    const commonKeywords = placeholderKeywords.filter(k => chartKeywords.includes(k));
    const overlapRatio = commonKeywords.length / Math.max(placeholderKeywords.length, chartKeywords.length);
    const keywordScore = Math.floor(overlapRatio * 50);
    score += keywordScore;
    console.log(`[Build]   Keyword overlap: +${keywordScore} (${commonKeywords.length}/${placeholderKeywords.length} keywords: ${commonKeywords.join(', ')})`);
  } else if (placeholderKeywords.length === 0 || chartKeywords.length === 0) {
    // Give partial credit if one side has no keywords (15 points)
    score += 15;
    console.log(`[Build]   Partial credit (missing keywords): +15`);
  }
  
  console.log(`[Build]   Final score: ${score}`);
  return score;
}

function mergeContentAndCharts(content: any, charts: any[], explanations: Map<string, string>): any {
  if (!content || charts.length === 0) return content;

  // Handle nested component structure (content.component.component)
  const actualContent = content.component || content;
  
  // Find all placeholders in the content
  const foundPlaceholders = findAllPlaceholders(actualContent);
  
  console.log(`[Build] Chart Merge Summary:`);
  console.log(`[Build] - Found ${foundPlaceholders.length} placeholders`);
  console.log(`[Build] - Available charts: ${charts.length}`);
  
  if (foundPlaceholders.length === 0) {
    console.log('[Build] No placeholders found - using legacy chart insertion mode');
    return insertChartsLegacyMode(actualContent, charts, explanations, content);
  }
  
  // Log found placeholders
  foundPlaceholders.forEach((p, i) => {
    console.log(`[Build] Placeholder ${i + 1}: ${p.type} - "${p.title}" at ${p.path.join('.')}`);
  });
  
  // Log available charts
  charts.forEach((c, i) => {
    const chartType = c.component || c.type || 'Unknown';
    const chartTitle = c.props?.title || c.title || 'Untitled';
    console.log(`[Build] Chart ${i + 1}: ${chartType} - "${chartTitle}"`);
  });
  
  // Match placeholders to charts using smart scoring
  const usedCharts = new Set<number>();
  const replacements = new Map<string, any>(); // placeholder text -> chart component
  
  foundPlaceholders.forEach((placeholder) => {
    let bestMatch = -1;
    let bestScore = 0;
    
    charts.forEach((chart, chartIndex) => {
      if (usedCharts.has(chartIndex)) return;
      
      const score = matchChartToPlaceholder(placeholder, chart);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = chartIndex;
      }
    });
    
    // Lowered threshold to accept type match alone (70 points)
    // Additional keyword matches will boost confidence but aren't strictly required
    const hasTypeMatch = bestScore >= 70; // Type match is sufficient
    const meetsThreshold = bestScore >= 70; // Accept any match with type alignment
    
    if (bestMatch >= 0 && hasTypeMatch && meetsThreshold) {
      usedCharts.add(bestMatch);
      replacements.set(placeholder.placeholder, charts[bestMatch]);
      console.log(`[Build] ✓ Matched "${placeholder.title}" to chart ${bestMatch + 1} (score: ${bestScore})`);
    } else {
      console.warn(`[Build] ✗ No match for placeholder "${placeholder.title}" (best score: ${bestScore}, needs: 70+ for type match)`);
      
      // Log this as a generation failure for metrics
      console.error(`[Build] CHART_GENERATION_FAILURE: Could not match placeholder "${placeholder.type}:${placeholder.title}"`);
    }
  });
  
  console.log(`[Build] Successfully matched ${replacements.size}/${foundPlaceholders.length} placeholders`);
  
  // Walk the content tree and replace placeholders with matched charts
  function replacePlaceholdersInContent(obj: any): any {
    if (!obj || typeof obj !== 'object') {
      if (typeof obj === 'string') {
        // Replace any matched placeholders in this string
        let result = obj;
        replacements.forEach((chart, placeholder) => {
          if (result.includes(placeholder)) {
            // For now, we can't inject components into strings directly
            // The string will be split and charts inserted at the parent level
            result = result.replace(placeholder, '');
          }
        });
        return result.trim() || obj; // Keep original if empty after replacement
      }
      return obj;
    }
    
    if (Array.isArray(obj)) {
      const result: any[] = [];
      obj.forEach(item => {
        const processed = replacePlaceholdersInContent(item);
        // Flatten arrays (when TextContent is split into multiple components)
        if (Array.isArray(processed)) {
          result.push(...processed);
        } else {
          result.push(processed);
        }
      });
      return result;
    }
    
    // Check for any string property that contains placeholders
    const result: any = { ...obj };
    
    // Special handling for TextContent with placeholders
    if (obj.component === 'TextContent' && obj.props?.textMarkdown) {
      const text = obj.props.textMarkdown;
      const placeholderRegex = /\{\{CHART_PLACEHOLDER:[^:]+:[^}]+\}\}/g;
      
      if (placeholderRegex.test(text)) {
        // Split text by placeholders and insert charts
        const parts = text.split(placeholderRegex);
        const matches = text.match(placeholderRegex) || [];
        const children: any[] = [];
        
        for (let i = 0; i < parts.length; i++) {
          // Add text before placeholder
          if (parts[i].trim()) {
            children.push({
              component: 'TextContent',
              props: { textMarkdown: parts[i] }
            });
          }
          
          // Add matched chart if available
          if (i < matches.length && replacements.has(matches[i])) {
            const chart = replacements.get(matches[i]);
            children.push(chart);
          }
        }
        
        return children.length > 1 ? children : (children[0] || obj);
      }
    }
    
    // Recursively process all properties
    if (obj.props) {
      result.props = { ...obj.props };
      if (obj.props.children) {
        result.props.children = replacePlaceholdersInContent(obj.props.children);
      }
      
      // Process other string properties
      for (const [key, value] of Object.entries(obj.props)) {
        if (key !== 'children') {
          result.props[key] = replacePlaceholdersInContent(value);
        }
      }
    }
    
    return result;
  }
  
  // Process the content
  let processedContent = replacePlaceholdersInContent(actualContent);
  
  // Flatten any nested arrays that resulted from TextContent splitting
  function flattenChildren(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj;
    
    if (Array.isArray(obj)) {
      const flattened: any[] = [];
      obj.forEach(item => {
        const processed = flattenChildren(item);
        if (Array.isArray(processed)) {
          flattened.push(...processed);
        } else {
          flattened.push(processed);
        }
      });
      return flattened;
    }
    
    const result = { ...obj };
    if (obj.props?.children) {
      result.props = { ...obj.props, children: flattenChildren(obj.props.children) };
    }
    
    return result;
  }
  
  processedContent = flattenChildren(processedContent);
  
  // Append any unused charts at the end
  const unusedCharts = charts.filter((_, index) => !usedCharts.has(index));
  
  if (unusedCharts.length > 0) {
    console.log(`[Build] Appending ${unusedCharts.length} unmatched charts at the end`);
    
    if (processedContent.component === 'Card' && processedContent.props?.children) {
      const children = Array.isArray(processedContent.props.children) 
        ? processedContent.props.children 
        : [processedContent.props.children];
      
      processedContent = {
        ...processedContent,
        props: {
          ...processedContent.props,
          children: [...children, ...unusedCharts]
        }
      };
    } else if (Array.isArray(processedContent)) {
      processedContent = [...processedContent, ...unusedCharts];
    }
  }
  
  // Return with correct structure
  if (content.component) {
    return { component: processedContent };
  }
  
  return processedContent;
}

function insertChartsLegacyMode(actualContent: any, charts: any[], explanations: Map<string, string>, originalContent: any): any {
  // Insert charts evenly distributed throughout the content for legacy reports without placeholders
  if (actualContent.component === 'Card' && Array.isArray(actualContent.props?.children)) {
    const children = actualContent.props.children;
    const result: any[] = [];
    
    let chartIndex = 0;
    
    for (let i = 0; i < children.length; i++) {
      result.push(children[i]);
      
      // After every 2-3 content blocks, insert a chart with explanation
      if (i > 0 && i % 2 === 0 && chartIndex < charts.length) {
        const chartId = `chart-${chartIndex}`;
        const explanation = explanations.get(chartId);
        
        // Add intro text with explanation or simple intro
        if (explanation) {
          result.push({
            component: 'TextContent',
            props: { 
              textMarkdown: explanation,
              className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
            }
          });
        } else {
          result.push({
            component: 'TextContent',
            props: { 
              textMarkdown: 'The following visualization provides additional context:',
              className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
            }
          });
        }
        
        result.push(charts[chartIndex]);
        chartIndex++;
      }
    }
    
    // Append any remaining charts at the end
    while (chartIndex < charts.length) {
      const chartId = `chart-${chartIndex}`;
      const explanation = explanations.get(chartId);
      
      if (explanation) {
        result.push({
          component: 'TextContent',
          props: { 
            textMarkdown: explanation,
            className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
          }
        });
      } else {
        result.push({
          component: 'TextContent',
          props: { 
            textMarkdown: 'Additional supporting data visualization:',
            className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
          }
        });
      }
      
      result.push(charts[chartIndex]);
      chartIndex++;
    }
    
    // Return with correct structure
    if (originalContent.component) {
      return {
        component: {
          ...actualContent,
          props: {
            ...actualContent.props,
            children: result
          }
        }
      };
    }
    
    return {
      ...actualContent,
      props: {
        ...actualContent.props,
        children: result
      }
    };
  }
  
  return originalContent;
}

const SECTION_TEMPLATES = {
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
    { id: 'solutions', name: 'Solutions & Best Practices', focus: 'Proven solutions, lessons learned (500 words max)' },
    { id: 'metrics', name: 'Success Metrics', focus: 'KPIs, measurement strategies (500 words max)' },
    { id: 'recommendations', name: 'Adoption Roadmap', focus: 'Strategic guidance, next steps (500 words max)' }
  ],
  comparison: [
    { id: 'overview', name: 'Market Landscape', focus: 'Overview of options, market context (500 words max)' },
    { id: 'criteria', name: 'Evaluation Criteria', focus: 'Key decision factors, priorities (500 words max)' },
    { id: 'features', name: 'Feature Comparison', focus: 'Core capabilities comparison (500 words max)' },
    { id: 'technical', name: 'Technical Comparison', focus: 'Architecture, performance comparison (500 words max)' },
    { id: 'integration', name: 'Integration Capabilities', focus: 'API, ecosystem comparison (500 words max)' },
    { id: 'security', name: 'Security Comparison', focus: 'Security features, compliance (500 words max)' },
    { id: 'pricing', name: 'Pricing Comparison', focus: 'Cost models, TCO analysis (500 words max)' },
    { id: 'usecases', name: 'Use Case Fit', focus: 'Best fit scenarios for each option (500 words max)' },
    { id: 'recommendations', name: 'Decision Matrix', focus: 'Selection guidance, final recommendations (500 words max)' }
  ]
};

// Chart requirements generator
function generateChartRequirementsFromSections(
  includedSections: string[],
  detailLevel: string,
  customization?: any
): string {
  const chartMap: Record<string, { type: string; title: string; priority: string; dataPoints: number }[]> = {
    pricing_costs: [
      { type: 'BarChartV2', title: 'Pricing Tiers (£/user/month)', priority: 'required', dataPoints: 3 },
      { type: 'LineChartV2', title: 'TCO Projection (1-3 years)', priority: 'required', dataPoints: 4 }
    ],
    performance: [
      { type: 'LineChartV2', title: 'Latency (p50/p95 in ms)', priority: 'required', dataPoints: 6 },
      { type: 'BarChartV2', title: 'Throughput (req/s)', priority: 'recommended', dataPoints: 4 }
    ],
    reliability_recovery: [
      { type: 'BarChartV2', title: 'SLA & MTTR Metrics', priority: 'required', dataPoints: 3 }
    ],
    security: [
      { type: 'RadarChartV2', title: 'Security Posture', priority: 'recommended', dataPoints: 5 }
    ],
    sentiment_adoption_signals: [
      { type: 'PieChartV2', title: 'Sentiment Distribution', priority: 'required', dataPoints: 3 },
      { type: 'BarChartV2', title: 'Community Activity', priority: 'recommended', dataPoints: 3 }
    ],
    scalability: [
      { type: 'LineChartV2', title: 'Scaling Limits', priority: 'recommended', dataPoints: 4 },
      { type: 'RadialChartV2', title: 'Capacity Utilization', priority: 'recommended', dataPoints: 4 }
    ],
    compliance_data_protection: [
      { type: 'RadarChartV2', title: 'Compliance Coverage', priority: 'recommended', dataPoints: 6 }
    ],
    maturity_assessment: [
      { type: 'RadialChartV2', title: 'Maturity Levels', priority: 'recommended', dataPoints: 4 }
    ]
  };

  const requestedCharts = includedSections.flatMap(section => chartMap[section] || []);
  const requiredCharts = requestedCharts.filter(c => c.priority === 'required');
  const recommendedCharts = requestedCharts.filter(c => c.priority === 'recommended');
  
  // Apply detail level multiplier
  let baseMultiplier = detailLevel === 'comprehensive' ? 1.5 : detailLevel === 'balanced' ? 1 : 0.7;
  
  // Apply maxDetailLevel.chartCount override if provided
  if (customization?.maxDetailLevel?.chartCount) {
    if (customization.maxDetailLevel.chartCount === 'maximum') {
      baseMultiplier = 2.0;
    } else if (customization.maxDetailLevel.chartCount === 'high') {
      baseMultiplier = 1.5;
    }
  }
  
  const targetChartCount = Math.ceil(requestedCharts.length * baseMultiplier);
  
  // Chart styling from customization
  const chartType = customization?.chartStyle?.chartType || 'v2';
  const showGrid = customization?.chartStyle?.showGrid !== false;
  const showLegend = customization?.chartStyle?.showLegend !== false;
  const colorPalette = customization?.chartStyle?.colorPalette || 'default';
  const maxChartsPerSection = customization?.components?.maxChartsPerSection || 5;

  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL VISUALIZATION REQUIREMENTS (PRIORITY: MAXIMUM)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TARGET: ${targetChartCount} charts minimum (${requiredCharts.length} required + ${recommendedCharts.length} recommended)
MAX CHARTS PER SECTION: ${maxChartsPerSection}

CHART STYLING REQUIREMENTS:
- Chart Version: ${chartType.toUpperCase()} (use ${chartType === 'v2' ? 'BarChartV2, LineChartV2, AreaChartV2, PieChartV2, RadarChartV2, RadialChartV2' : 'BarChart, LineChart, etc.'})
- Color Palette: ${colorPalette.toUpperCase()}
- Show Grid Lines: ${showGrid ? 'YES' : 'NO'}
- Show Legend: ${showLegend ? 'YES' : 'NO'}
${customization?.chartStyle?.customColors ? `- Custom Colors: ${customization.chartStyle.customColors.join(', ')}` : ''}

REQUIRED CHARTS (MUST INCLUDE):
${requiredCharts.map((c, i) => `
  ${i + 1}. ${c.type}: "${c.title}"
     - Data points: ${c.dataPoints} minimum
     - Format: { data: { labels: [...], series: [{ category: "...", values: [...] }] } }
`).join('')}

RECOMMENDED CHARTS (STRONGLY ENCOURAGED):
${recommendedCharts.map((c, i) => `
  ${i + 1}. ${c.type}: "${c.title}"
`).join('')}

CHART GENERATION RULES:
1. PRIORITIZE CHARTS OVER TEXT - Each chart is worth 500+ words
2. Use real data from context when available
3. Generate realistic estimates when data is missing (mark as "estimated" in metadata)
4. Every chart MUST have:
   - Meaningful title
   - At least ${Math.min(...requestedCharts.map(c => c.dataPoints))} data points
   - Proper labels and series structure
   - Source attribution in metadata
5. Prefer multiple small focused charts over one complex chart
6. Use appropriate chart types for data:
   - Trends over time: LineChartV2, AreaChartV2
   - Comparisons: BarChartV2
   - Distributions/proportions: PieChartV2
   - Multi-dimensional: RadarChartV2
   - Progress/capacity/maturity: RadialChartV2

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}

// Customization instructions generator
function generateCustomizationInstructions(customization: any): string {
  const typography = customization.typography || {};
  const layout = customization.layout || {};
  const components = customization.components || {};
  
  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ADVANCED CUSTOMIZATION SETTINGS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TYPOGRAPHY:
- Heading Font: ${typography.headingFont || 'Inter'}
- Body Font: ${typography.bodyFont || 'Inter'}
- Monospace Font: ${typography.monoFont || 'Fira Code'}
- Type Scale: ${typography.scale || 'medium'}
- Heading Weight: ${typography.headingWeight || 'semibold'}

LAYOUT:
- Density: ${layout.density || 'comfortable'}
- Column Count: ${layout.columnCount || 'auto'}
- Card Style: ${layout.cardStyle || 'minimal'}
- Max Width: ${layout.maxWidth || 'default'}

COMPONENT VISIBILITY:
- Mini Cards: ${components.showMiniCards !== false ? 'ENABLED' : 'DISABLED'}
- Accordions: ${components.showAccordions !== false ? 'ENABLED' : 'DISABLED'}
- Tables: ${components.showTables !== false ? 'ENABLED' : 'DISABLED'}
- Quotes: ${components.showQuotes !== false ? 'ENABLED' : 'DISABLED'}
- Badges: ${components.showBadges !== false ? 'ENABLED' : 'DISABLED'}

CRITICAL: Apply these settings throughout the entire report for consistent styling.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}

// Token budget optimizer
function generateTokenBudgetInstructions(
  themeMode: string,
  includedSections: string[],
  detailLevel: string,
  customization?: any
): string {
  const sectionCount = includedSections.length || 10;
  
  // Calculate target tokens based on detail level and maxDetailLevel override
  let baseTargetTokens = detailLevel === 'comprehensive' ? 8000 : detailLevel === 'balanced' ? 5000 : 3000;
  
  if (customization?.maxDetailLevel?.wordCount) {
    if (customization.maxDetailLevel.wordCount === 'maximum') {
      baseTargetTokens = 12000; // ~10,000 words
    } else if (customization.maxDetailLevel.wordCount === 'extended') {
      baseTargetTokens = 9000; // ~6,000 words
    }
  }
  
  const tokensPerSection = Math.floor(baseTargetTokens / sectionCount);
  const chartTokenBudget = Math.floor(tokensPerSection * 0.6); // 60% for charts
  const textTokenBudget = Math.floor(tokensPerSection * 0.4); // 40% for text

  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOKEN BUDGET OPTIMISATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Output Budget: ${baseTargetTokens} tokens (~${Math.floor(baseTargetTokens * 0.75)} words)
Sections: ${sectionCount}
Per Section: ${tokensPerSection} tokens

ALLOCATION PER SECTION:
- Charts/Visualisations: ${chartTokenBudget} tokens (60%) ← PRIORITY
- Text/Narrative: ${textTokenBudget} tokens (40%)

OPTIMISATION STRATEGY:
1. **Chart-First Approach**: Generate charts before writing text
2. **Compact Text**: Use bullet points, tables, and concise prose
3. **No Redundancy**: Don't repeat chart data in text
4. **Smart Truncation**: If approaching token limit, drop text before charts
5. **Empty Sections**: If no meaningful data, omit section entirely (empty sections waste tokens)

THEME MODE: ${themeMode}
- Use theme-appropriate color tokens from theme_hooks
- Ensure chart labels are readable in ${themeMode} mode
- Test with theme.${themeMode}.gridline for grid visibility

CRITICAL: Prioritize DATA DENSITY over word count. One well-designed chart > 10 paragraphs.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ContextItem {
  id: string;
  title: string;
  source_url: string;
  captured_at: string;
  excerpt: string;
  tags: string[];
  metadata?: Record<string, unknown>;
}

function validateContextItem(item: unknown): ContextItem | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as Record<string, unknown>;
  
  if (typeof candidate.id !== 'string' || candidate.id.length === 0 || candidate.id.length > 128) return null;
  if (typeof candidate.title !== 'string' || candidate.title.length === 0 || candidate.title.length > 512) return null;
  if (typeof candidate.source_url !== 'string' || candidate.source_url.length === 0 || candidate.source_url.length > 2048) return null;
  if (typeof candidate.captured_at !== 'string' || candidate.captured_at.length === 0 || candidate.captured_at.length > 64) return null;
  if (typeof candidate.excerpt !== 'string' || candidate.excerpt.length === 0 || candidate.excerpt.length > 5000) return null;
  if (!Array.isArray(candidate.tags) || candidate.tags.length > 32) return null;
  if (!candidate.tags.every(tag => typeof tag === 'string' && tag.length > 0 && tag.length <= 64)) return null;
  
  return {
    id: candidate.id,
    title: candidate.title,
    source_url: candidate.source_url,
    captured_at: candidate.captured_at,
    excerpt: candidate.excerpt,
    tags: candidate.tags as string[],
    metadata: candidate.metadata && typeof candidate.metadata === 'object' ? candidate.metadata as Record<string, unknown> : undefined,
  };
}

interface SecuritySummary {
  kevTotal: number | null;
  kevOpen: number | null;
  kevClosed: number | null;
  cveTotal: number;
  cveIds: string[];
  mttrHours: number | null;
  mttrDays: number | null;
  mttrNote: string | null;
  ownedLinks: string[];
}

interface EnrichedContextResult {
  context: ContextItem[];
  summary: SecuritySummary | null;
}

const OWNED_DOMAINS = ["comparethecloud.net", "disruptive.live"];

function normaliseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function enrichSecurityContext(rawContext: ContextItem[]): EnrichedContextResult {
  const enrichedContext: ContextItem[] = rawContext.map((item) => ({
    ...item,
    tags: Array.isArray(item.tags) ? [...item.tags] : [],
    metadata: item.metadata ? { ...item.metadata } : undefined,
  }));

  const kevTotals: number[] = [];
  const kevOpen: number[] = [];
  const kevClosed: number[] = [];
  const cveTotals: number[] = [];
  const mttrHours: number[] = [];
  const mttrDays: number[] = [];
  let mttrNote: string | null = null;

  const cveIds = new Set<string>();
  const ownedLinks = new Set<string>();

  const kevTagged = new Set<number>();

  enrichedContext.forEach((item, index) => {
    const combined = `${item.title ?? ""} ${item.excerpt ?? ""}`;
    const cveMatches = combined.match(/CVE-\d{4}-\d{4,7}/gi);
    if (cveMatches) {
      cveMatches.forEach((match) => cveIds.add(match.toUpperCase()));
    }

    const tags = Array.isArray(item.tags)
      ? item.tags.filter((tag): tag is string => typeof tag === "string")
      : [];
    if (tags.some((tag) => tag.toLowerCase().includes("kev"))) {
      kevTagged.add(index);
    }

    const addOwnedLink = (value: string | undefined) => {
      if (!value) return;
      try {
        const url = new URL(value);
        if (OWNED_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) {
          ownedLinks.add(url.toString());
        }
      } catch (_err) {
        // ignore invalid URLs
      }
    };

    if (item.source_url) {
      addOwnedLink(item.source_url);
    }

    const metadata = item.metadata && typeof item.metadata === "object" ? item.metadata as Record<string, unknown> : null;
    if (!metadata) {
      return;
    }

    for (const [key, value] of Object.entries(metadata)) {
      const lowerKey = key.toLowerCase();
      const numeric = normaliseNumber(value);

      if (numeric !== null) {
        if (lowerKey.includes("kev") && lowerKey.includes("total")) {
          kevTotals.push(numeric);
        } else if (lowerKey.includes("kev") && lowerKey.includes("open")) {
          kevOpen.push(numeric);
        } else if (lowerKey.includes("kev") && (lowerKey.includes("close") || lowerKey.includes("resolved"))) {
          kevClosed.push(numeric);
        } else if (lowerKey.includes("cve") && (lowerKey.includes("total") || lowerKey.includes("count"))) {
          cveTotals.push(numeric);
        } else if (lowerKey.includes("mttr") && lowerKey.includes("hour")) {
          mttrHours.push(numeric);
        } else if (lowerKey.includes("mttr") && lowerKey.includes("day")) {
          mttrDays.push(numeric);
        }
      } else if (typeof value === "string" && lowerKey.includes("mttr") && !mttrNote) {
        mttrNote = value;
      }

      if (lowerKey.includes("owned") && lowerKey.includes("url")) {
        if (typeof value === "string") {
          addOwnedLink(value);
        } else if (Array.isArray(value)) {
          value.forEach((entry) => {
            if (typeof entry === "string") {
              addOwnedLink(entry);
            } else if (entry && typeof entry === "object") {
              const maybeUrl = (entry as Record<string, unknown>).url;
              if (typeof maybeUrl === "string") {
                addOwnedLink(maybeUrl);
              }
            }
          });
        } else if (value && typeof value === "object") {
          const maybeUrl = (value as Record<string, unknown>).url;
          if (typeof maybeUrl === "string") {
            addOwnedLink(maybeUrl);
          }
        }
      }

      if (lowerKey.includes("cve")) {
        if (typeof value === "string" && /CVE-\d{4}-\d{4,7}/i.test(value)) {
          value.match(/CVE-\d{4}-\d{4,7}/gi)?.forEach((match) => cveIds.add(match.toUpperCase()));
        } else if (Array.isArray(value)) {
          value.forEach((entry) => {
            if (typeof entry === "string" && /CVE-\d{4}-\d{4,7}/i.test(entry)) {
              entry.match(/CVE-\d{4}-\d{4,7}/gi)?.forEach((match) => cveIds.add(match.toUpperCase()));
            }
          });
        }
      }
    }
  });

  const pickMax = (values: number[], fallback: number | null = null): number | null => {
    if (values.length === 0) return fallback;
    return Math.max(...values);
  };

  const pickAverage = (values: number[]): number | null => {
    if (values.length === 0) return null;
    const total = values.reduce((sum, value) => sum + value, 0);
    return total / values.length;
  };

  const kevTotal = pickMax(kevTotals, kevTagged.size > 0 ? kevTagged.size : null);
  const kevOpenCount = pickMax(kevOpen, null);
  const kevClosedCount = pickMax(kevClosed, null);
  const cveTotal = pickMax(cveTotals, cveIds.size);
  const avgMttrHours = pickAverage(mttrHours);
  const avgMttrDays = pickAverage(mttrDays);

  const hasSummary = Boolean(
    kevTotal !== null ||
    kevOpenCount !== null ||
    kevClosedCount !== null ||
    cveTotal !== null ||
    avgMttrHours !== null ||
    avgMttrDays !== null ||
    mttrNote ||
    ownedLinks.size > 0,
  );

  let summary: SecuritySummary | null = null;

  if (hasSummary) {
    summary = {
      kevTotal,
      kevOpen: kevOpenCount,
      kevClosed: kevClosedCount,
      cveTotal: cveTotal ?? cveIds.size,
      cveIds: Array.from(cveIds).sort(),
      mttrHours: avgMttrHours,
      mttrDays: avgMttrDays,
      mttrNote,
      ownedLinks: Array.from(ownedLinks),
    };

    const summaryLines: string[] = [];
    if (kevTotal !== null) summaryLines.push(`KEV total ${kevTotal}`);
    if (kevOpenCount !== null) summaryLines.push(`Open KEV ${kevOpenCount}`);
    if (kevClosedCount !== null) summaryLines.push(`Closed KEV ${kevClosedCount}`);
    if (cveTotal !== null) summaryLines.push(`CVE references ${cveTotal}`);
    if (avgMttrHours !== null) summaryLines.push(`MTTR ${avgMttrHours.toFixed(1)}h`);
    if (avgMttrDays !== null) summaryLines.push(`MTTR ${avgMttrDays.toFixed(1)}d`);
    if (mttrNote) summaryLines.push(`Note ${mttrNote}`);
    if (ownedLinks.size > 0) summaryLines.push(`Owned links ${Array.from(ownedLinks).join(", ")}`);

    const summaryContext: ContextItem = {
      id: "ctx_security_snapshot",
      title: "Security response snapshot",
      source_url: "internal://security-summary",
      captured_at: "1970-01-01T00:00:00Z",
      excerpt: summaryLines.join(" \u2014 "),
      tags: ["security", "kev", "cve", "mttr", ...(ownedLinks.size > 0 ? ["owned"] : [])],
      metadata: {
        security_summary: summary,
      },
    };

    const alreadyHasSummary = enrichedContext.some((item) => item.id === summaryContext.id);
    if (!alreadyHasSummary && enrichedContext.length < 50) {
      enrichedContext.push(summaryContext);
    }
  }

  return { context: enrichedContext, summary };
}

interface BuildRequest {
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

function validateBuildRequest(body: unknown): { valid: false; error: string } | { valid: true; data: BuildRequest } {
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

const MAX_CONTEXT_ITEMS = 50;

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function markDashboardFailed(
  client: ReturnType<typeof createClient>,
  slug: string,
  message: string,
  requestId?: string,
  userEmail?: string,
  reportTitle?: string,
  reportType?: string,
) {
  const logPrefix = requestId ? `[${requestId}] ` : "";
  const { error } = await client
    .from("dashboard")
    // @ts-ignore - Deno type inference issue with Supabase client update types
    .update({
      processing_status: 'failed',
      processing_error: message,
    })
    .eq("slug", slug);

  if (error) {
    console.error(`${logPrefix}Failed to mark dashboard ${slug} as failed:`, error);
  } else {
    console.log(`${logPrefix}Marked dashboard ${slug} as failed: ${message}`);
  }

  // Send admin alert email for all failures
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      
      await adminClient.functions.invoke('send-admin-alert', {
        body: {
          alertType: 'report_failed',
          reportSlug: slug,
          userEmail: userEmail || 'unknown@example.com',
          reportTitle: reportTitle || slug,
          errorMessage: message,
          reportType: reportType || 'unknown',
          requestId: requestId,
        }
      });
      console.log(`${logPrefix}Admin alert email sent for failed report: ${slug}`);
    }
  } catch (alertError) {
    console.error(`${logPrefix}Failed to send admin alert email:`, alertError);
  }
}

type AuthResult =
  | { success: true; token: string; user: { id: string; email?: string } }
  | { success: false; status: number; message: string };

async function authenticateRequest(req: Request, requestBody?: any): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { success: false, status: 401, message: "Missing Authorization header" };
  }

  // Extract JWT token from Authorization header
  const token = authHeader.replace("Bearer ", "");
  
  try {
    // Decode JWT to extract user info
    // Since verify_jwt = true in config, Supabase already validated the token
    const parts = token.split(".");
    if (parts.length !== 3) {
      return { success: false, status: 401, message: "Invalid token format" };
    }
    
    const payload = JSON.parse(atob(parts[1]));
    
    // Check for service role token (used by process-queue)
    if (payload.role === "service_role") {
      // Service-to-service call - user_id must be in request body
      const userId = requestBody?.user_id || requestBody?._user_id;
      if (!userId) {
        return { success: false, status: 401, message: "Service call missing user_id" };
      }
      console.log("[Auth] Service role token detected, using user_id from request body:", userId);
      return {
        success: true,
        token,
        user: {
          id: userId,
          email: requestBody?.user_email
        }
      };
    }
    
    if (!payload.sub) {
      return { success: false, status: 401, message: "Invalid token payload" };
    }
    
    return {
      success: true,
      token,
      user: {
        id: payload.sub,
        email: payload.email
      }
    };
  } catch (error) {
    console.error("Token decode error:", error);
    return { success: false, status: 401, message: "Invalid token" };
  }
}

Deno.serve(async (req: Request) => {
  const requestId = crypto.randomUUID().split('-')[0]; // Short ID for easier tracking
  const requestStart = Date.now();
  
  console.log(`[${requestId}] ========== Build request started at ${new Date().toISOString()} ==========`);
  
  if (req.method === "OPTIONS") {
    console.log(`[${requestId}] CORS preflight request`);
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    console.log(`[${requestId}] Invalid method: ${req.method}`);
    return respond(405, { error: "Method not allowed" });
  }

  // Pre-parse body to check for service role calls
  let preBody: any = null;
  try {
    const clonedReq = req.clone();
    preBody = await clonedReq.json();
  } catch { /* ignore */ }

  const authResult = await authenticateRequest(req, preBody);
  if (!authResult.success) {
    console.log(`[${requestId}] Authentication failed: ${authResult.message}`);
    return respond(authResult.status, { error: authResult.message });
  }

  const { user, token: userToken } = authResult;
  console.log(`[${requestId}] Authenticated user: ${user.email} (${user.id})`);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(`[${requestId}] Missing Supabase configuration`);
    return respond(500, { error: "Server configuration error" });
  }

  const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    let parsedRequest: BuildRequest;
    try {
      const body = await req.json();
      console.log(`[${requestId}] Request body received:`, JSON.stringify(body).substring(0, 200) + '...');
      const validation = validateBuildRequest(body);
      if (!validation.valid) {
        console.log(`[${requestId}] Validation failed: ${validation.error}`);
        return respond(400, { error: validation.error });
      }
      parsedRequest = validation.data;
      console.log(`[${requestId}] Request validated - slug: ${parsedRequest.slug}, subject: ${parsedRequest.subject}`);
      
      // Validate subject is not empty
      if (!parsedRequest.subject || parsedRequest.subject.trim().length === 0) {
        console.error(`[${requestId}] Invalid subject: empty or missing`);
        return respond(400, { error: "Subject is required" });
      }
      console.log(`[${requestId}] ✓ Subject validated: "${parsedRequest.subject}"`);
      
      // Validate admin role for rebuild
      if (parsedRequest.rebuild) {
        console.log(`[${requestId}] Rebuild requested, checking admin role...`);
        const { data: roles } = await adminSupabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .in("role", ["admin", "superadmin"]);

        const isAdmin = roles && roles.length > 0;
        if (!isAdmin) {
          console.warn(`[${requestId}] Non-admin user ${user.id} attempted to rebuild report`);
          return respond(403, { error: "Only admins can regenerate reports" });
        }
        console.log(`[${requestId}] ✓ Admin role verified for rebuild`);
      }
    } catch (parseError) {
      console.error(`[${requestId}] JSON parse error:`, parseError);
      return respond(400, { error: "Invalid JSON body" });
    }

    const {
      slug,
      subject,
      system_prompt_override,
      tenant_id,
      context: incomingContext = [],
      comparison_weights,
      sheet_override,
      sentiment_options,
      report_type,
      is_confidential = false,
      model,
      control_frame_id,
      detail_level,
      theme_mode,
      included_sections,
      customization,
      rebuild = false,
      wizard_id: rawWizardId,
      form_data: rawFormData,
      meta
    } = parsedRequest as any;
    
    // Extract wizard_id and form_data from meta if not provided directly
    const wizard_id = rawWizardId || meta?.wizard_id;
    const form_data = rawFormData || meta?.wizard_data;
    
    console.log(`[${requestId}] Build handler started`, {
      slug,
      rebuild,
      report_type,
      detail_level,
      hasWizardId: !!wizard_id,
      hasFormData: !!form_data,
      formDataEntities: form_data?.entities,
      formDataDimensions: form_data?.dimensions,
      timestamp: new Date().toISOString()
    });
    
    const startTime = Date.now();

    // Check for active A/B experiments
    const reportType = report_type || 'vendor';
    const experiment = await selectExperiment(reportType, adminSupabase);
    let promptModification = "";
    
    if (experiment) {
      console.log(`[${requestId}] Using experiment: ${experiment.id} (${experiment.variant})`);
      promptModification = experiment.prompt;
    }

    const { context: contextWithSecurity, summary: securitySummary } = enrichSecurityContext(incomingContext);
    const context = contextWithSecurity;
    
    // Initialize enrichment tracking variables
    let enrichedContext = [...context];
    
    // Initialize control frame template variable
    let selectedControlFrameTemplate: any = null;
    
    // Wizard support: fetch wizard configuration if wizard_id provided
    let wizardSystemPrompt: string | null = null;
    let wizardComponentMappings: any[] = [];
    if (wizard_id && form_data) {
      console.log(`[${requestId}] Fetching wizard configuration: ${wizard_id}`);
      try {
        const { data: wizard, error: wizardError } = await adminSupabase
          .from('custom_wizards')
          .select('form_schema, system_prompt')
          .eq('id', wizard_id)
          .single();
        
        if (wizardError) {
          console.error(`[${requestId}] Error fetching wizard:`, wizardError);
        } else if (wizard) {
          console.log(`[${requestId}] Wizard loaded successfully`);
          
          // Extract component mappings from form_schema
          if (wizard.form_schema?.components) {
            wizardComponentMappings = wizard.form_schema.components;
            console.log(`[${requestId}] Found ${wizardComponentMappings.length} component mappings`);
          }
          
          // Use wizard system prompt if not overridden
          if (wizard.system_prompt && !system_prompt_override) {
            wizardSystemPrompt = wizard.system_prompt;
            console.log(`[${requestId}] Using wizard system prompt`);
          }
        }
      } catch (wizardFetchError) {
        console.error(`[${requestId}] Unexpected error fetching wizard:`, wizardFetchError);
      }
    }
    
    // Fetch and include reference sources if there's room in context
    const referenceSourcesAdded = { count: 0, sources: [] as string[] };
    if (enrichedContext.length < MAX_CONTEXT_ITEMS) {
      try {
        const { data: referenceSources, error: refError } = await adminSupabase
          .from("reference_sources")
          .select("id, name, domain, description, tags, priority")
          .eq("is_active", true)
          .eq("auto_include", true)
          .order("priority", { ascending: false })
          .limit(Math.min(5, MAX_CONTEXT_ITEMS - enrichedContext.length));

        if (refError) {
          console.warn("Failed to fetch reference sources:", refError);
        } else if (referenceSources && referenceSources.length > 0) {
          // Add reference sources as context items
          for (const source of referenceSources) {
            if (enrichedContext.length >= MAX_CONTEXT_ITEMS) break;
            
            const referenceContextItem: ContextItem = {
              id: `ref_source_${source.id}`,
              title: `${source.name} - Reference Content`,
              source_url: `https://${source.domain}`,
              captured_at: new Date().toISOString(),
              excerpt: source.description || `Reference content from ${source.name} at ${source.domain}. Check this domain for relevant articles and information related to the report subject.`,
              tags: [...(source.tags || []), "reference", "auto-included"],
              metadata: {
                reference_source_id: source.id,
                domain: source.domain,
                priority: source.priority,
              },
            };
            
            enrichedContext.push(referenceContextItem);
            referenceSourcesAdded.count++;
            referenceSourcesAdded.sources.push(source.name);
          }
          
          console.log(`Added ${referenceSourcesAdded.count} reference sources to context:`, referenceSourcesAdded.sources.join(", "));
        }
      } catch (refFetchError) {
        console.error("Error fetching reference sources:", refFetchError);
        // Continue without reference sources - non-fatal error
      }
    }

    // Validate report_type if provided
    if (report_type) {
      const { data: validTypes, error: typesError } = await adminSupabase
        .from("report_types")
        .select("name")
        .eq("is_active", true);

      if (typesError) {
        console.error("Error fetching report types:", typesError);
        return respond(500, { error: "Failed to validate report type" });
      }

      const validTypeNames = validTypes?.map((t: any) => t.name) || [];
      if (!validTypeNames.includes(report_type)) {
        return respond(400, { 
          error: "Invalid report type", 
          valid_types: validTypeNames 
        });
      }
    }

    const normalizedReportType = report_type?.trim().toLowerCase() ?? null;
    let resolvedReportType = normalizedReportType && normalizedReportType.length > 0
      ? normalizedReportType
      : null;

    // CRITICAL VALIDATION: Ensure slug prefix matches report_type
    if (slug && resolvedReportType) {
      const slugPrefix = slug.split('-')[0];
      const expectedType = slugPrefix === 'vendor' ? 'vendor' :
                          slugPrefix === 'technology' ? 'technology' :
                          slugPrefix === 'practice' ? 'practice' :
                          slugPrefix === 'comparison' ? 'comparison' :
                          null;

      if (expectedType && expectedType !== resolvedReportType) {
        console.error(`[${requestId}] CRITICAL: report_type mismatch! Slug prefix: ${slugPrefix}, reported type: ${resolvedReportType}`);
        // Override with slug-derived type to prevent data corruption
        resolvedReportType = expectedType;
        console.warn(`[${requestId}] Overriding report_type to ${expectedType} based on slug`);
      }
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // PHASE 0: INITIALIZE DASHBOARD ENTRY
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    console.log(`[${requestId}] 📝 Creating initial dashboard entry for slug: ${slug}`);
    try {
      const { error: dashboardInitError } = await adminSupabase
        .from("dashboard")
        .upsert(
          {
            slug,
            hash: '', // Will be updated later
            c1_response: { status: 'initializing' },
            processing_status: 'processing',
            processing_error: null,
            tenant_id,
            owner_id: user.id,
            is_confidential,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          { onConflict: "slug" }
        );

      if (dashboardInitError) {
        console.error(`[${requestId}] Failed to create dashboard entry:`, dashboardInitError);
        throw new Error(`Dashboard initialization failed: ${dashboardInitError.message}`);
      }
      
      console.log(`[${requestId}] ✅ Dashboard entry created successfully`);
    } catch (dashErr) {
      console.error(`[${requestId}] Exception creating dashboard:`, dashErr);
      throw dashErr;
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // PHASE 1: REAL-TIME TOOL INTEGRATION & PROGRESS TRACKING
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    // Calculate smart chart count based on report type and content
    const smartChartCount = calculateSmartChartCount(
      resolvedReportType,
      customization?.maxDetailLevel,
      included_sections?.length || 10
    );
    
    // Initialize progress tracking
    await updateReportProgress(slug, {
      stage: 'initializing',
      progress: 5,
      sectionsTotal: included_sections?.length || 10,
      sectionsComplete: 0,
      chartsGenerated: 0,
      chartsTarget: smartChartCount,
      toolCallsCompleted: 0,
      toolCallsTotal: 3,
      estimatedTimeRemaining: (customization?.maxDetailLevel?.wordCount === 'maximum' || 
                               customization?.maxDetailLevel?.chartCount === 'maximum' ||
                               customization?.maxDetailLevel?.contextDepth === 'maximum') ? 1200 : 180 // 20 min vs 3 min
    }, supabaseUrl, serviceRoleKey);

    console.log(`[${requestId}] 🔧 Starting tool-based intelligence gathering...`);
    
    // Update progress: research phase
    await updateReportProgress(slug, {
      stage: 'research',
      progress: 15,
      currentSection: 'Gathering real-time intelligence',
      toolCallsCompleted: 0,
      toolCallsTotal: 3
    }, supabaseUrl, serviceRoleKey);

    // Enrich report with real-time tool calling
    let toolEnrichmentData: {
      toolResults: Array<{
        toolName: string;
        success: boolean;
        data?: any;
        error?: string;
      }>;
      enrichedPrompt: string;
      toolCallCount: number;
    } = {
      toolResults: [],
      enrichedPrompt: '',
      toolCallCount: 0
    };
    
    try {
      toolEnrichmentData = await enrichReportWithTools(
        subject,
        resolvedReportType || 'general',
        enrichedContext,
        supabaseUrl,
        serviceRoleKey
      );
      
      console.log(`[${requestId}] ✅ Tool enrichment complete: ${toolEnrichmentData.toolCallCount} tools called`);
      
      // Update progress: research complete
      await updateReportProgress(slug, {
        stage: 'research',
        progress: 30,
        currentSection: 'Processing intelligence data',
        toolCallsCompleted: toolEnrichmentData.toolCallCount,
        toolCallsTotal: toolEnrichmentData.toolCallCount
      }, supabaseUrl, serviceRoleKey);
    } catch (toolError) {
      console.error(`[${requestId}] ⚠️ Tool enrichment failed:`, toolError);
      // Continue without tool enrichment - non-fatal
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // PHASE 2: REPORT GENERATION WITH PROGRESS TRACKING
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    // Update progress: generation starting
    await updateReportProgress(slug, {
      stage: 'generation',
      progress: 40,
      currentSection: 'Building report structure',
      estimatedTimeRemaining: 120
    }, supabaseUrl, serviceRoleKey);

    const promptKey = "universal_report";

    let configuredPromptVersion: number | null = null;
    let configuredControlFrameTemplateId: string | null = null;

    try {
      const { data: appSettingsRow, error: appSettingsError } = await adminSupabase
        .from("app_settings")
        .select("default_prompt_version, default_control_frame_template_id")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (appSettingsError) {
        console.error("Failed to load app settings:", appSettingsError);
      } else if (appSettingsRow) {
        const rawVersion = appSettingsRow.default_prompt_version;
        if (typeof rawVersion === "number") {
          configuredPromptVersion = rawVersion;
        } else if (typeof rawVersion === "string") {
          const parsed = Number.parseInt(rawVersion, 10);
          if (Number.isFinite(parsed)) {
            configuredPromptVersion = parsed;
          }
        }

        if (typeof appSettingsRow.default_control_frame_template_id === "string") {
          configuredControlFrameTemplateId = appSettingsRow.default_control_frame_template_id;
        }
      }
    } catch (settingsError) {
      console.error("Unexpected error loading app settings:", settingsError);
    }

    // Select control frame by report_type AND detail_level for better matching
    if (detail_level && !control_frame_id) {
      try {
        // FIRST: Try to find control frame matching BOTH report_type AND detail_level
        let template = null;
        
        if (resolvedReportType) {
          const { data: typeMatch, error: typeError } = await adminSupabase
            .from("control_frame_templates")
            .select("*")
            .eq("is_active", true)
            .eq("detail_level", detail_level)
            .ilike("name", `%${resolvedReportType}%`)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          
          if (!typeError && typeMatch) {
            template = typeMatch;
            console.log(`✅ Selected report-type-specific control frame "${template.name}" for ${resolvedReportType} + ${detail_level}`);
          }
        }
        
        // FALLBACK: If no type-specific match, get any control frame for detail_level
        if (!template) {
          const { data: levelMatch, error: levelError } = await adminSupabase
            .from("control_frame_templates")
            .select("*")
            .eq("is_active", true)
            .eq("detail_level", detail_level)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          
          if (!levelError && levelMatch) {
            template = levelMatch;
            console.log(`⚠️ Using fallback control frame "${template.name}" for detail_level: ${detail_level}`);
          }
        }
        
        if (template) {
          selectedControlFrameTemplate = template;
          configuredControlFrameTemplateId = template.id;
        }
      } catch (levelLookupError) {
        console.error("Unexpected error fetching control frame:", levelLookupError);
      }
    }

    console.log(
      `Building report for slug: ${slug}, tenant: ${tenant_id || "global"}, report_type: ${resolvedReportType || "(none)"}`
    );

    type PromptScope = "tenant" | "type" | "global";
    type PromptFilters = { tenant_id?: string | null; type?: string | null };
    type PromptCandidate = { scope: PromptScope; filters: PromptFilters };

    const getPromptByScope = async (
      scope: PromptScope,
      filters: PromptFilters = {}
    ): Promise<{ content: string; sha256: string; version: number } | null> => {
      let query = adminSupabase
        .from("prompt")
        .select("content, sha256, version")
        .eq("is_active", true)
        .eq("prompt_key", promptKey)
        .eq("scope", scope)
        .order("created_at", { ascending: false })
        .limit(1);

      if (filters.tenant_id !== undefined) {
        query = filters.tenant_id === null
          ? query.is("tenant_id", null)
          : query.eq("tenant_id", filters.tenant_id);
      }

      if (filters.type !== undefined) {
        query = filters.type === null
          ? query.is("type", null)
          : query.eq("type", filters.type);
      }

      const { data, error } = await query;
      if (error) {
        throw error;
      }

      return data?.[0] ?? null;
    };

    const promptCandidates: PromptCandidate[] = [];

    if (tenant_id && resolvedReportType) {
      promptCandidates.push({
        scope: "tenant",
        filters: { tenant_id, type: resolvedReportType }
      });
    }

    if (tenant_id) {
      promptCandidates.push({ scope: "tenant", filters: { tenant_id, type: null } });
    }

    if (resolvedReportType) {
      promptCandidates.push({ scope: "global", filters: { type: resolvedReportType } });
    }

    promptCandidates.push({ scope: "global", filters: {} });

    let activePrompt: { content: string; sha256: string; version: number } | null = null;

    if (configuredPromptVersion !== null) {
      try {
        const { data: configuredPrompt, error: configuredPromptError } = await adminSupabase
          .from("prompt")
          .select("content, sha256, version")
          .eq("prompt_key", promptKey)
          .eq("version", configuredPromptVersion)
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (configuredPromptError) {
          console.error("Error fetching configured prompt version:", configuredPromptError);
        } else if (configuredPrompt) {
          activePrompt = configuredPrompt;
          console.log(`Using configured prompt version ${configuredPrompt.version}`);
        }
      } catch (promptVersionError) {
        console.error("Unexpected error loading configured prompt version:", promptVersionError);
      }
    }

    if (!activePrompt) {
      for (const candidate of promptCandidates) {
        const prompt = await getPromptByScope(candidate.scope, candidate.filters);
        if (prompt) {
          activePrompt = prompt;
          break;
        }
      }
    }

    if (!activePrompt) {
      throw new Error("No suitable prompt found");
    }

    let controlFrameTemplateContent: string | null = null;

    if (configuredControlFrameTemplateId) {
      try {
        const { data: configuredTemplate, error: configuredTemplateError } = await adminSupabase
          .from("control_frame_templates")
          .select("content")
          .eq("id", configuredControlFrameTemplateId)
          .maybeSingle();

        if (configuredTemplateError) {
          console.error("Error fetching configured control frame template:", configuredTemplateError);
        } else if (configuredTemplate?.content) {
          controlFrameTemplateContent = configuredTemplate.content;
        }
      } catch (templateByIdError) {
        console.error("Unexpected error loading configured control frame template:", templateByIdError);
      }
    }

    if (!controlFrameTemplateContent) {
      try {
        const { data: activeTemplate, error: activeTemplateError } = await adminSupabase
          .from("control_frame_templates")
          .select("content")
          .eq("is_active", true)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (activeTemplateError) {
          console.error("Error fetching active control frame template:", activeTemplateError);
        } else if (activeTemplate?.content) {
          controlFrameTemplateContent = activeTemplate.content;
        }
      } catch (activeTemplateError) {
        console.error("Unexpected error loading active control frame template:", activeTemplateError);
      }
    }

    // Fetch design tokens for variable substitution
    const { data: designTokens } = await adminSupabase
      .from("design_tokens")
      .select("tokens")
      .eq("name", "default")
      .single();

    const tokens = designTokens?.tokens as any || {};
    const lightColors = tokens?.colors?.light || {};
    const typography = tokens?.typography || {};

    // Fetch chart requirements for this report type
    let chartRequirements = "";
    if (resolvedReportType) {
      const { data: chartReq } = await adminSupabase
        .from("chart_requirements")
        .select("requirements")
        .eq("report_type", resolvedReportType)
        .eq("is_active", true)
        .single();
      
      if (chartReq) {
        chartRequirements = `\n\n${chartReq.requirements}`;
      }
    }

    // Apply placeholder substitutions
    let systemPrompt = system_prompt_override || wizardSystemPrompt || activePrompt.content;
    
    // Replace {{variables}} in wizard system prompt with form data
    if (wizardSystemPrompt && form_data) {
      console.log(`[${requestId}] Replacing wizard variables with form data`);
      systemPrompt = systemPrompt.replace(/\{\{([^}]+)\}\}/g, (match, fieldId) => {
        const value = form_data[fieldId];
        return value !== undefined ? String(value) : match;
      });
    }
    let resolvedControlFrameTemplate = controlFrameTemplateContent;
    const LOGIN_URL = Deno.env.get("LOGIN_URL") || "https://example.com/login";
    const HERO_IMAGE_URL = Deno.env.get("HERO_IMAGE_URL") || "https://placehold.co/600x400";

    // ⚠️ CRITICAL: Add UK English enforcement FIRST, before any other instructions
    const ukEnglishPreamble = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🇬🇧 UK ENGLISH REQUIREMENT - READ THIS FIRST
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ MANDATORY: This ENTIRE report must be written in UK ENGLISH.

FORBIDDEN AMERICAN SPELLINGS (These are ERRORS - Never use):
❌ optimize, organize, realize, analyze, maximize, minimize
❌ color, favor, honor, labor, behavior, flavor
❌ center, meter, liter, theater
❌ defense, offense, license (noun form)
❌ catalog, dialog, traveling, modeling, labeling
❌ gray, aluminum, sulfur

REQUIRED UK SPELLINGS (Always use):
✅ optimise, organise, realise, analyse, maximise, minimise
✅ colour, favour, honour, labour, behaviour, flavour
✅ centre, metre, litre, theatre
✅ defence, offence, licence (noun), license (verb only)
✅ catalogue, dialogue, travelling, modelling, labelling
✅ grey, aluminium, sulphur
✅ practise (verb), practice (noun)
✅ whilst, amongst, towards

FORMAT STANDARDS:
- Dates: DD/MM/YYYY (e.g., 06/11/2025)
- Currency: £ (pound sterling)
- Numbers: £1,234.56 (comma thousands separator)

Before completing, verify ALL -ize/-ization/-or/-er/-ense endings are UK spelling.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

`;
    
    systemPrompt = ukEnglishPreamble + systemPrompt;

    // Extract comparison items for metadata
    const comparisonItems = enrichedContext
      ?.map((item: any) => item.title)
      .filter(Boolean)
      .join(", ") || "";

    // Initialize partner selection variables early (used in substitutions)
    let selectedPartners: any[] = [];

    // Build substitution map with runtime variables
    const CTC_LOGO_URL = "https://comparethecloud.net/wp-content/uploads/2023/01/ctc-logo.png";
    const ownedLinksJson = securitySummary?.ownedLinks 
      ? JSON.stringify(securitySummary.ownedLinks)
      : "[]";
    const partnersJson = selectedPartners.length > 0
      ? JSON.stringify(selectedPartners.map(p => ({
          name: p.name,
          website: p.website_url,
          category: p.category,
          tags: p.tags || []
        })))
      : "[]";

    const substitutions: Record<string, string> = {
      // Basic env variables
      "{{LOGIN_URL}}": LOGIN_URL,
      "{{HERO_IMAGE_URL}}": HERO_IMAGE_URL,
      "{{CTC_LOGO_URL}}": CTC_LOGO_URL,
      
      // Runtime variables
      "{{owned_links}}": ownedLinksJson,
      "{{partners}}": partnersJson,
      
      // Design tokens - colors (HSL format)
      "{{PRIMARY_COLOR}}": lightColors.primary || "221 83% 53%",
      "{{SECONDARY_COLOR}}": lightColors.secondary || "220 13% 95%",
      "{{ACCENT_COLOR}}": lightColors.accent || "210 100% 95%",
      "{{SUCCESS_COLOR}}": lightColors.success || "142 71% 45%",
      "{{WARNING_COLOR}}": lightColors.warning || "38 92% 50%",
      "{{DANGER_COLOR}}": lightColors.destructive || "0 84% 60%",
      "{{MUTED_COLOR}}": lightColors.muted || "220 13% 95%",
      
      // Design tokens - typography
      "{{BRAND_FONT}}": typography?.fontFamilies?.sans || "'Inter', 'Helvetica Neue', Arial, sans-serif",
      "{{HEADING_FONT}}": typography?.fontFamilies?.heading || "'Sora', 'Inter', 'Helvetica Neue', Arial, sans-serif",
      "{{MONO_FONT}}": typography?.fontFamilies?.mono || "'Fira Code', 'SFMono-Regular', 'Menlo', monospace",
      
      // Report metadata
        "{{REPORT_TITLE}}": slug.replace(/-/g, " ").replace(/\b\w/g, (letter: string) => letter.toUpperCase()),
      "{{REPORT_SLUG}}": slug,
      "{{REPORT_TYPE}}": resolvedReportType || "general",
      "{{SUBJECT}}": subject,
      "{{COMPARISON_ITEMS}}": comparisonItems,
      "{{CONTEXT_COUNT}}": String(enrichedContext?.length || 0),
      
      // Localisation
      "{{CURRENCY}}": "£",
      "{{LOCALE}}": "en-GB",
      
      // Chart requirements
      "{{CHART_REQUIREMENTS}}": chartRequirements,
    };

    // Apply all substitutions
    for (const [placeholder, value] of Object.entries(substitutions)) {
      systemPrompt = systemPrompt.replace(new RegExp(placeholder, "g"), value);
      if (resolvedControlFrameTemplate) {
        resolvedControlFrameTemplate = resolvedControlFrameTemplate.replace(new RegExp(placeholder, "g"), value);
      }
    }

    // Generate comprehensive chart requirements based on included sections
    const chartRequirementsPrompt = generateChartRequirementsFromSections(
      included_sections || [],
      detail_level || 'balanced',
      customization
    );
    
    // Add vendor-specific instructions for vendor reports
    let vendorInstructions = '';
    if (resolvedReportType === 'vendor' && selectedPartners.length > 0) {
      const vendorNames = selectedPartners.map(p => p.name).join(', ');
      vendorInstructions = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VENDOR REPORT REQUIREMENTS (CRITICAL)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ This is a VENDOR COMPARISON report. You MUST:

1. NAME SPECIFIC VENDORS/PRODUCTS throughout the report
   - Use actual product names: ${vendorNames}
   - NEVER use generic terms like "SME Cloud Suite" or "Mid-Market ERP"
   - Example: "Xero" not "Cloud Accounting Platform"
   - Example: "Sage Business Cloud" not "Finance Management System"

2. COMPARE NAMED VENDORS in all sections:
   - Market Position: Compare specific vendors by name
   - Capabilities: Show features per named vendor
   - Pricing: Show costs for named vendors
   - Implementation: Discuss vendor-specific approaches

3. USE VENDOR NAMES IN CHARTS:
   - Chart series MUST use vendor names: ["Xero", "Sage", "QuickBooks"]
   - Chart titles MUST reference vendors: "Feature Comparison: Xero vs Sage vs QuickBooks"
   - NEVER use placeholders like "Product A", "Solution B", "Vendor 1"

Available vendors for this report: ${vendorNames}

If the subject mentions a specific vendor (e.g., "Accountancy Systems"), treat that as the category and compare the specific products listed above.

⛔ FORBIDDEN CONTENT - DO NOT GENERATE:
- NO fictional case studies or customer stories
- NO invented company names like "RetailSecure UK", "GlobalBank Corp", etc.
- NO made-up implementation timelines or project narratives
- NO fabricated testimonials or quotes
- Stick to FACTUAL vendor comparisons based on real product capabilities
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

`;
    }
    
    // Add strict UK English enforcement - MUST BE FIRST IN SYSTEM PROMPT
    const ukEnglishInstructions = `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
UK ENGLISH LANGUAGE REQUIREMENTS (CRITICAL - NON-NEGOTIABLE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ ABSOLUTE REQUIREMENT: This report MUST be written in UK ENGLISH ONLY.

FORBIDDEN US ENGLISH SPELLINGS - THESE ARE ERRORS:
❌ NEVER USE: optimize, organize, realize, analyze, paralyze
❌ NEVER USE: color, favor, honor, labor, flavor
❌ NEVER USE: center, meter, liter, theater
❌ NEVER USE: defense, offense, license (as noun)
❌ NEVER USE: catalog, dialog, program (when referring to schedule/agenda)
❌ NEVER USE: gray, aluminum, sulfur
❌ NEVER USE: traveling, modeling, labeling (single L)

✅ REQUIRED UK ENGLISH SPELLINGS:
✅ optimise, organise, realise, analyse, paralyse
✅ colour, favour, honour, labour, flavour
✅ centre, metre, litre, theatre
✅ defence, offence, licence (noun), license (verb)
✅ catalogue, dialogue, programme (for schedule/agenda), program (for software only)
✅ grey, aluminium, sulphur
✅ travelling, modelling, labelling (double L)
✅ practise (verb), practice (noun)
✅ whilst, amongst, towards (British forms)

FORMATTING STANDARDS:
- DATE FORMAT: DD/MM/YYYY (e.g., 06/11/2025, never 11/06/2025)
- CURRENCY: £ symbol (pound sterling)
- NUMBERS: Use comma for thousands separator: £1,234.56
- TIME: 24-hour format preferred (e.g., 14:00, not 2:00 PM)

VERIFICATION: Before finalising output, verify EVERY word ending in -ize, -ization, -or, -er, -ense to ensure UK spelling.

This is a UK-based publication for UK readers. Any US spelling is a critical error.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

    const componentRestrictions = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPONENT RESTRICTIONS (CRITICAL - NON-NEGOTIABLE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${vendorInstructions}

FORBIDDEN INTERACTIVE COMPONENTS - NEVER USE THESE:
❌ Form - No form wrappers or form submission handlers
❌ Input - No text input fields (use TextContent to display data instead)
❌ Select - No dropdown selectors (use List to display options)
❌ RadioGroup, RadioItem - No radio button groups
❌ Checkbox - No checkboxes (use TagBlock to show selected items)
❌ Textarea - No text areas
❌ DatePicker, TimePicker - No date/time pickers
❌ FileUpload - No file upload fields
❌ Slider - No slider controls
❌ Switch, Toggle - No toggle switches
❌ Button - No standalone buttons (exception: ButtonGroup for tab navigation only)

REPORTS MUST BE READ-ONLY: All components must display information only. Users cannot interact with forms or inputs.

ALLOWED DISPLAY COMPONENTS:
✅ TextContent, Callout, TagBlock, List, ListBlock, Table
✅ Card, Accordion, Tabs, Steps, Carousel, SectionBlock
✅ BarChartV2, LineChartV2, PieChartV2, RadarChartV2, AreaChartV2
✅ MiniCard, MiniCardBlock, DataTile, Stats
✅ Header, InlineHeader, Divider, Separator
✅ ButtonGroup (ONLY for tab/section navigation, not form submission)

If you need to show configuration options or settings, use a Table or List component to display them as read-only information.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
    
    systemPrompt += `\n\n${chartRequirementsPrompt}${ukEnglishInstructions}${componentRestrictions}`;

    // Add token budget optimization instructions
    const tokenBudgetInstructions = generateTokenBudgetInstructions(
      theme_mode || 'dark',
      included_sections || [],
      detail_level || 'balanced',
      customization
    );
    
    systemPrompt += `\n\n${tokenBudgetInstructions}`;
    
    // Add advanced customization instructions
    if (customization) {
      const customizationInstructions = generateCustomizationInstructions(customization);
      systemPrompt += `\n\n${customizationInstructions}`;
    }

    if (resolvedControlFrameTemplate && resolvedControlFrameTemplate.trim().length > 0) {
      systemPrompt += `\n\nCONTROL FRAME TEMPLATE\n${resolvedControlFrameTemplate.trim()}`;
    }

    // Validate slug matches report type
    if (resolvedReportType) {
      validateSlugMatchesReportType(slug, resolvedReportType, requestId);
    }

    // Compute hash for caching
    const hashInput = JSON.stringify({
      prompt_sha256: activePrompt.sha256,
      control_frame_template: resolvedControlFrameTemplate ?? null,
      subject,
      type: resolvedReportType,
      context: context,
      comparison_weights,
      sheet_override,
      sentiment_options,
      control_frame_id,
      security_summary: securitySummary,
      detail_level,
      theme_mode,
      included_sections,
      customization,
    });
    const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hashInput));
    const hash = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    // Check if cached dashboard exists and capture owner assignments
    const { data: existingDashboard, error: existingError } = await adminSupabase
      .from("dashboard")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    console.log(`[${requestId}] Cache check`, {
      hasExisting: !!existingDashboard,
      hashMatch: existingDashboard?.hash === hash,
      currentHash: hash,
      existingHash: existingDashboard?.hash,
      rebuild,
      willUseCache: existingDashboard && existingDashboard.hash === hash && !rebuild
    });
    
    if (existingDashboard && existingDashboard.hash === hash && !rebuild) {
      console.log(`[${requestId}] Cache hit for slug: ${slug}`);
      
      // Track analytics
      await adminSupabase.from("analytics_event").insert({
        tenant_id,
        user_id: user.id,
        event: "dashboard_viewed",
        report_slug: slug,
        meta: { cache_hit: true }
      });

      return new Response(
        JSON.stringify({
          slug,
          etag: hash,
          c1_response: existingDashboard.c1_response,
          cached: true,
          prompt_version: existingDashboard.prompt_version,
          prompt_sha256: existingDashboard.prompt_sha256,
          context: context,
          enriched_context: enrichedContext,
          security_summary: securitySummary,
          credits_used: 0, // No credits used for cached responses
          control_frame_version: null,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json", "ETag": hash }
        }
      );
    }

    if (rebuild) {
      console.log(`[${requestId}] Rebuild requested, bypassing cache and resetting progress`);
      // Delete old progress to ensure fresh tracking
      await adminSupabase.from("report_progress").delete().eq("slug", slug);
    }

    console.log(`Cache miss for slug: ${slug}, invoking analysis service`);

    // Create placeholder record with processing status
    console.log(`[${requestId}] Creating placeholder dashboard record with processing status`);
    const { error: placeholderError } = await adminSupabase
      .from("dashboard")
      .upsert({
        slug,
        tenant_id,
        owner_id: user.id,
        hash,
        processing_status: 'processing',
        c1_response: { status: 'processing', message: 'Report generation in progress...' },
        is_confidential,
        is_stale: false,
      }, { onConflict: 'slug' });

    if (placeholderError) {
      console.error(`[${requestId}] Failed to create placeholder:`, placeholderError);
    }

    // Check if Maximum Detail mode is enabled
    const isMaximumDetail = customization?.maxDetailLevel && 
                           (customization.maxDetailLevel.wordCount === 'maximum' || 
                            customization.maxDetailLevel.chartCount === 'maximum' ||
                            customization.maxDetailLevel.contextDepth === 'maximum');
    
    const template = report_type ? SECTION_TEMPLATES[report_type as keyof typeof SECTION_TEMPLATES] : undefined;
    const sections = isMaximumDetail ? (template || SECTION_TEMPLATES.vendor) : [];
    
    if (isMaximumDetail) {
      console.log(`[${requestId}] Maximum Detail mode enabled - using chunked generation with ${sections.length} sections`);
      await adminSupabase
        .from('report_progress')
        .upsert({
          slug,
          stage: 'initializing',
          progress: 0,
          sections_complete: 0,
          sections_total: sections.length,
          charts_generated: 0,
          charts_target: (customization?.maxDetailLevel?.chartCount === 'maximum' ? 20 : 15),
          estimated_time_remaining: sections.length * 180, // 3 minutes per section
          tool_calls_completed: 0,
          tool_calls_total: 10,
          current_section: 'Initializing report structure',
          updated_at: new Date().toISOString()
        });
    }

    // Keep request alive until completion - don't use EdgeRuntime.waitUntil
    // This prevents premature function shutdown that was causing stuck reports
    console.log(`[${requestId}] Starting synchronous report generation (keeping request alive)...`);
    
    try {
    const checkExecutionTime = () => {
      const elapsed = Date.now() - requestStart;
      if (elapsed > 780000) { // 13 minutes - warn
        console.warn(`[${requestId}] ⚠️ Approaching edge function timeout: ${(elapsed / 1000).toFixed(1)}s elapsed`);
      }
      if (elapsed > 840000) { // 14 minutes - critical
        throw new Error('Edge function timeout approaching - generation aborted to prevent hanging');
      }
    };
    
    // Check user credits before generating new report
    const { data: userTokens, error: tokensError } = await adminSupabase
      .from("user_tokens")
      .select("tokens_remaining")
      .eq("user_id", user.id)
      .maybeSingle();

    if (tokensError) {
      console.error("Error checking user tokens:", tokensError);
      const errorMessage = "Failed to check user credits";
      await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
      throw new Error(errorMessage);
    }

    // If no tokens record exists, create one with default values
    if (!userTokens) {
      console.log(`Creating default tokens record for user ${user.id}`);
      const { error: insertError } = await adminSupabase
        .from("user_tokens")
        .insert({
          user_id: user.id,
          tokens_remaining: 10,
          tokens_total: 10
        });

      if (insertError) {
        console.error("Failed to create tokens record:", insertError);
        const errorMessage = "Failed to initialize user credits";
        await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
        throw new Error(errorMessage);
      }
    } else if (userTokens.tokens_remaining <= 0) {
      const errorMessage = "[CREDITS_EXHAUSTED] You have no remaining credits to generate new reports.";
      await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
      throw new Error(errorMessage);
    }

    let controlFrameTemplate: Record<string, unknown> | null = null;

    if (control_frame_id) {
      const { data: controlFrameRow, error: controlFrameError } = await adminSupabase
        .from("control_frame_templates")
        .select("content")
        .eq("id", control_frame_id)
        .eq("is_active", true)
        .maybeSingle();

      if (controlFrameError) {
        console.error("Error fetching control frame template:", controlFrameError);
        const errorMessage = "Failed to load control frame template";
        await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
        throw new Error(errorMessage);
      }

      if (!controlFrameRow) {
        const errorMessage = "Invalid control frame template selection";
        await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
        throw new Error(errorMessage);
      }

      try {
        controlFrameTemplate = typeof controlFrameRow.content === "string"
          ? JSON.parse(controlFrameRow.content)
          : (controlFrameRow.content ?? {});
      } catch (parseError) {
        console.error("Failed to parse control frame template content:", parseError);
        controlFrameTemplate = {};
      }
    }

    // Deduct credit
    const creditDeducted = await adminSupabase.rpc("deduct_user_token", { _user_id: user.id });

    if (creditDeducted.error || !creditDeducted.data) {
      console.error("Failed to deduct credit:", creditDeducted.error);
      const errorMessage = "Unable to process credit deduction. Please try again.";
      await markDashboardFailed(adminSupabase as any, slug, errorMessage, requestId, user.email, subject, report_type);
      throw new Error(errorMessage);
    }

    const remainingCredits = userTokens ? userTokens.tokens_remaining - 1 : 9;
    console.log(`Credit deducted for user ${user.id}. Remaining: ${remainingCredits}`);

    // Send admin alert if user is out of credits or running low
    if (remainingCredits <= 0 || remainingCredits <= 2) {
      const alertType = remainingCredits <= 0 ? 'quota_exhausted' : 'quota_low';
      console.log(`[${requestId}] 📧 Triggering ${alertType} alert for user ${user.email}`);
      
      try {
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-admin-alert`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({
            alertType,
            userEmail: user.email,
            userId: user.id,
            tokensRemaining: remainingCredits,
            reportTitle: subject,
          }),
        });
        console.log(`[${requestId}] ✅ Admin alert sent`);
      } catch (alertError) {
        console.error(`[${requestId}] ⚠️ Failed to send admin alert:`, alertError);
        // Don't fail the report generation if alert fails
      }
    }

    // Extract tech tags from context bundles for partner matching
    const contextTags = new Set<string>();
      enrichedContext.forEach((item) => {
        const tags = Array.isArray(item.tags)
          ? item.tags.filter((tag): tag is string => typeof tag === "string")
          : [];

        tags.forEach((tag) => contextTags.add(tag.toLowerCase()));
      });

    console.log(`Extracted ${contextTags.size} unique tags from context:`, Array.from(contextTags));

    // Fetch partner weights for scoring
    const { data: weights } = await adminSupabase
      .from("partner_weights")
      .select("*")
      .limit(1)
      .maybeSingle();

    const partnerWeights = weights || {
      tag_match_weight: 1.0,
      engagement_weight: 1.0,
      tier_boost_weight: 1.0,
      freshness_weight: 1.0,
      evidence_weight: 1.0
    };

    const MIN_PARTNERS = 5;
    const MAX_PARTNERS = 10;

    if (contextTags.size > 0) {
      // First: Get partners matching tags
      const { data: tagMatchedPartners, error: tagError } = await adminSupabase
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .not("hidden", "eq", true);

      if (!tagError && tagMatchedPartners) {
        // Calculate tag match scores
        const scoredPartners = tagMatchedPartners
          .map((partner: any) => {
            const partnerTags = partner.tags || [];
            const matchCount = partnerTags.filter((tag: string) => 
              contextTags.has(tag.toLowerCase())
            ).length;
            
            return {
              ...partner,
              tag_match_score: matchCount
            };
          })
          .filter((p: any) => p.tag_match_score > 0)
          .sort((a: any, b: any) => b.tag_match_score - a.tag_match_score);

        selectedPartners = scoredPartners.slice(0, MAX_PARTNERS);
        console.log(`Found ${selectedPartners.length} tag-matched partners`);
      }
    }

    // Second: If not enough partners, add weighted top partners
    if (selectedPartners.length < MIN_PARTNERS) {
      const neededCount = MIN_PARTNERS - selectedPartners.length;
      console.log(`Need ${neededCount} more partners, fetching by weight...`);

      const excludeIds = selectedPartners.map(p => p.id);
      const { data: additionalPartners, error: weightError } = await adminSupabase
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .not("hidden", "eq", true)
        .not("id", "in", `(${excludeIds.join(",") || "'00000000-0000-0000-0000-000000000000'"})`);

      if (!weightError && additionalPartners) {
        // Calculate weighted scores
        const tierValues: Record<string, number> = { gold: 3, silver: 2, bronze: 1 };
        const now = Date.now();

        const scoredByWeight = additionalPartners.map((partner: any) => {
          const engagement = partner.engagement_score || 0;
          const tierBoost = tierValues[partner.category?.toLowerCase()] || 0;
          const lastActive = partner.last_active_at ? new Date(partner.last_active_at).getTime() : 0;
          const daysSinceActive = (now - lastActive) / (1000 * 60 * 60 * 24);
          const freshnessScore = Math.max(0, 1 - (daysSinceActive / 365));

          const totalScore = 
            (engagement * partnerWeights.engagement_weight) +
            (tierBoost * partnerWeights.tier_boost_weight) +
            (freshnessScore * partnerWeights.freshness_weight);

          return {
            ...partner,
            weighted_score: totalScore
          };
        })
        .sort((a: any, b: any) => b.weighted_score - a.weighted_score)
        .slice(0, neededCount);

        selectedPartners = [...selectedPartners, ...scoredByWeight];
        console.log(`Added ${scoredByWeight.length} weighted partners. Total: ${selectedPartners.length}`);
      }
    }

    // Format partners for context
    const partnerContext = selectedPartners.length > 0
      ? `\n\nRelevant Partners:\n${selectedPartners.map(p =>
          `- ${p.name}: ${p.description || 'No description'}\n  Website: ${p.website_url || 'N/A'}\n  Tags: ${(p.tags || []).join(', ')}`
        ).join('\n')}`
      : '';

    let controlFrameContent: Record<string, unknown> | null = null;

    if (control_frame_id && controlFrameTemplate) {
      const runtimeVariables = {
        slug,
        subject,
        report_type: resolvedReportType,
        tenant_id: tenant_id ?? null,
        control_frame_id,
        context_count: enrichedContext.length,
        partner_count: selectedPartners.length,
        user_id: user.id,
        user_email: user.email ?? null,
        comparison_weights,
        sentiment_options,
        sheet_override,
        security_summary: securitySummary,
        theme_mode: theme_mode ?? 'dark',
        included_sections: included_sections ?? [],
      } satisfies Record<string, unknown>;

      controlFrameContent = applyControlFrameTemplate(
        controlFrameTemplate,
        runtimeVariables,
      ) as Record<string, unknown>;
    }

    // Call analysis service - using OpenAI directly
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY not configured");
    }

      // Extract comparison targets and dimensions from form_data for comparison reports
      let comparisonSection = '';
      if (resolvedReportType === 'comparison' && form_data) {
        const entities = form_data.entities;
        const dimensions = form_data.dimensions;
        
        if (typeof entities === 'string' && entities.trim()) {
          const entityList = entities.split(',').map((e: string) => e.trim()).filter(Boolean);
          if (entityList.length > 0) {
            comparisonSection += `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPARISON TARGETS (CRITICAL - USE THESE EXACT NAMES)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Compare the following entities: ${entityList.join(', ')}

YOU MUST:
1. Use these EXACT entity names throughout the report: ${entityList.join(', ')}
2. Compare ALL entities in every section and chart
3. NEVER use generic labels like "Option A", "Vendor 1", "Product B"
4. NEVER use the report title as a subject - use the individual entity names
`;
            console.log(`[${requestId}] Comparison entities extracted: ${entityList.join(', ')}`);
          }
        }
        
        if (typeof dimensions === 'string' && dimensions.trim()) {
          const dimensionList = dimensions.split(',').map((d: string) => d.trim()).filter(Boolean);
          if (dimensionList.length > 0) {
            comparisonSection += `\nEvaluate across these dimensions: ${dimensionList.join(', ')}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
            console.log(`[${requestId}] Comparison dimensions extracted: ${dimensionList.join(', ')}`);
          }
        }
      }

      const userMessage = enrichedContext.length > 0
        ? `Subject: ${subject}${comparisonSection}\n\nContext:\n${enrichedContext
            .map((contextItem: ContextItem) => {
              const tags = Array.isArray(contextItem.tags)
                ? contextItem.tags.filter((tag): tag is string => typeof tag === "string")
                : [];

              return `[${contextItem.id}] ${contextItem.title}\n${contextItem.excerpt}\nSource: ${contextItem.source_url}\nTags: ${tags.join(", ")}`;
            })
            .join("\n\n")}${partnerContext}`
        : `Subject: ${subject}${comparisonSection}${partnerContext}`;

    const metadataSections: string[] = [];

    if (securitySummary) {
      const lines: string[] = [];
      if (securitySummary.kevTotal !== null) {
        lines.push(`KEV total: ${securitySummary.kevTotal}`);
      }
      if (securitySummary.kevOpen !== null) {
        lines.push(`KEV open: ${securitySummary.kevOpen}`);
      }
      if (securitySummary.kevClosed !== null) {
        lines.push(`KEV closed: ${securitySummary.kevClosed}`);
      }
      if (securitySummary.cveTotal > 0) {
        lines.push(`CVE references: ${securitySummary.cveTotal}`);
      }
      if (securitySummary.mttrHours !== null) {
        lines.push(`MTTR (hours): ${securitySummary.mttrHours.toFixed(1)}`);
      }
      if (securitySummary.mttrDays !== null) {
        lines.push(`MTTR (days): ${securitySummary.mttrDays.toFixed(1)}`);
      }
      if (securitySummary.mttrNote) {
        lines.push(`Note: ${securitySummary.mttrNote}`);
      }
      if (securitySummary.ownedLinks.length > 0) {
        lines.push(`Owned links: ${securitySummary.ownedLinks.join(", ")}`);
      }

      if (lines.length > 0) {
        metadataSections.push(`Security Snapshot:\n${lines.map((line) => `- ${line}`).join("\n")}`);
      }
    }
    if (
      comparison_weights &&
      typeof comparison_weights === "object" &&
      Object.keys(comparison_weights).length > 0
    ) {
      metadataSections.push(
        `Comparison Weights:\n${Object.entries(comparison_weights)
          .map(([key, value]) => `- ${key}: ${value}`)
          .join("\n")}`
      );
    }
    if (sheet_override) {
      metadataSections.push(`Sheet Override: ${sheet_override}`);
    }
    if (
      sentiment_options &&
      typeof sentiment_options === "object" &&
      Object.keys(sentiment_options).length > 0
    ) {
      metadataSections.push(
        `Sentiment Options:\n${JSON.stringify(sentiment_options, null, 2)}`
      );
    }

    const extendedUserMessage =
      metadataSections.length > 0
        ? `${userMessage}\n\n${metadataSections.join("\n\n")}`
        : userMessage;

    // Append tool enrichment data if available
    const extendedUserMessageWithTools = toolEnrichmentData.enrichedPrompt
      ? `${extendedUserMessage}\n\n${toolEnrichmentData.enrichedPrompt}`
      : extendedUserMessage;

    // Update progress: calling AI model
    await updateReportProgress(slug, {
      stage: 'generation',
      progress: 60,
      currentSection: 'Generating report content',
      estimatedTimeRemaining: 90
    }, supabaseUrl, serviceRoleKey);
    
    const generationStartTime = Date.now();
    console.log(`[${requestId}] ⏱️ AI generation phase started at ${new Date().toISOString()}`);

    const requestedModel =
      typeof model === "string" && model.trim().length > 0 ? model.trim() : undefined;
    const envModel = Deno.env.get("OPENAI_MODEL")?.trim();
    const defaultModel = OPENAI_MODEL; // Use the constant defined at top of file (gpt-5.2)
    const modelToUse = requestedModel ?? (envModel && envModel.length > 0 ? envModel : defaultModel);

    console.log(`Using OpenAI model: ${modelToUse}`);

    // Apply banned terms filter to all text before sending to OpenAI (but allow terms matching the subject)
    const sanitizedSubject = subject; // Never sanitize the subject itself
    const sanitizedSystemPrompt = replaceBannedTerms(systemPrompt, subject);
    const sanitizedExtendedUserMessage = replaceBannedTerms(extendedUserMessageWithTools, subject);
    console.log(`[${requestId}] 🔒 Applied banned terms filter (preserving subject: "${subject}")`);

    // Extract prompt components for potential chunked generation
    const detailPromptInstructions = systemPrompt; // Full system prompt contains detail instructions
    const themePrompt = `THEME MODE: ${theme_mode || 'dark'}`;
    const chartRequirements = chartRequirementsPrompt;

    // Declare processedC1Data for both generation paths
    let processedC1Data: any;

    // Choose generation strategy
    if (isMaximumDetail) {
      console.log(`[${requestId}] 📝 Using chunked generation for Maximum Detail report (${sections.length} sections)`);
      
      // Check execution time before expensive operation
      checkExecutionTime();
      
      processedC1Data = await generateReportInChunks({
        requestId,
        slug,
        sections,
        fullPrompt: extendedUserMessageWithTools,
        subject: sanitizedSubject,
        customization,
        adminSupabase,
        report_type: resolvedReportType || 'vendor',
        enrichedContext,
        detailPromptInstructions,
        chartRequirements,
        themePrompt,
        comparisonWeightsPrompt: '', // Not currently used in chunked generation
        sentimentOptionsPrompt: '', // Not currently used in chunked generation
        experimentPromptModification: '', // Not currently used in chunked generation
        sheetOverridePrompt: '', // Not currently used in chunked generation
        controlFrameTemplate: controlFrameContent
      });
    } else if (resolvedReportType === 'technology' || resolvedReportType === 'vendor' || resolvedReportType === 'comparison') {
      // Single-pass OpenAI generation with inline charts
      console.log(`[${requestId}] 🚀 Using OpenAI GPT-5 for ${resolvedReportType} report`);
      
      // Check execution time before expensive operation
      checkExecutionTime();
      
      // Calculate expected chart count using existing helper
      const smartChartCount = calculateSmartChartCount(
        resolvedReportType,
        customization?.maxDetailLevel,
        included_sections?.length || 10
      );
      
      processedC1Data = await generateWithHybridAI({
        requestId,
        subject: sanitizedSubject,
        report_type: resolvedReportType || 'technology',
        expectedChartCount: smartChartCount,
        userMessage: sanitizedExtendedUserMessage,
        controlFrame: ENABLE_CONTROL_FRAME ? controlFrameContent : null,
        detailLevel: detail_level || 'balanced'
      });
      
      console.log(`[${requestId}] ✅ OpenAI generation complete with integrated charts`);
    } else {
      // Standard single-call generation

      const messages = buildThesysMessages(
        sanitizedSystemPrompt, 
        ENABLE_CONTROL_FRAME ? controlFrameContent : null, 
        sanitizedExtendedUserMessage
      );

      console.log(`[${requestId}] 📊 Building OpenAI payload with control frame:`, ENABLE_CONTROL_FRAME ? (control_frame_id || 'none') : 'disabled');
      
      const c1Payload = {
        model: modelToUse,
        messages,
        response_format: { type: "json_object" },
        max_completion_tokens: 16384 // GPT-5 uses max_completion_tokens
      };
      
      // Log subject before AI call for debugging
      console.log(`[${requestId}] 🎯 Calling AI with subject: "${subject}"`);
      console.log(`[${requestId}] 📝 User message preview: ${extendedUserMessageWithTools.substring(0, 300)}...`);

      // Use OpenAI API directly
      const openaiEndpoint = "https://api.openai.com/v1/chat/completions";

      let c1Data: unknown;
      let usedFallbackProvider = false;

      console.log(`[${requestId}] 🚀 Calling OpenAI endpoint: ${openaiEndpoint}`);
      console.log(`[${requestId}] 🚀 Using model: ${modelToUse}`);
      
      let response: Response | null = null;

      // Try OpenAI first
      try {
        // Create abort controller with 90s timeout (faster fallback)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 90000); // 90 seconds
        
        console.log(`[${requestId}] 🚀 Making OpenAI API call with 90s timeout...`);
        
        response = await fetch(openaiEndpoint, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(c1Payload),
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        console.log(`[${requestId}] 📥 OpenAI response status: ${response.status}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`OpenAI API error ${response.status}: ${errorText.slice(0, 200)}`);
        }
      } catch (openaiErr) {
        const errorMessage = openaiErr instanceof Error ? openaiErr.message : String(openaiErr);
        const isTimeout = openaiErr instanceof Error && openaiErr.name === 'AbortError';
        
        console.warn(`[${requestId}] ⚠️ [PRIMARY] OpenAI ${isTimeout ? 'timed out' : 'failed'}: ${errorMessage}`);
        console.log(`[${requestId}] 🔄 [FALLBACK CHAIN] OpenAI (${OPENAI_TIMEOUT_MS/1000}s) -> Gemini Direct (${GEMINI_TIMEOUT_MS/1000}s) -> Perplexity (${PERPLEXITY_TIMEOUT_MS/1000}s)`);
        
        // Try Google Gemini Direct as primary fallback
        try {
          console.log(`[${requestId}] 🔄 [FALLBACK 1/2] Trying Google Gemini Direct API...`);
          const fallbackContent = await generateWithGeminiDirect(
            requestId,
            sanitizedSystemPrompt,
            sanitizedExtendedUserMessage,
            GEMINI_TIMEOUT_MS
          );
          
          usedFallbackProvider = true;
          
          // Parse the fallback response with repair
          let cleanedContent = cleanupThesysContent(fallbackContent);
          c1Data = safeJSONParse(cleanedContent, requestId);
          
          console.log(`[${requestId}] ✅ [FALLBACK 1] Gemini Direct succeeded`);
          
        } catch (geminiErr) {
          // Gemini failed - try Perplexity as secondary fallback
          console.warn(`[${requestId}] ⚠️ [FALLBACK 1] Gemini Direct failed: ${geminiErr instanceof Error ? geminiErr.message : String(geminiErr)}`);
          console.log(`[${requestId}] 🔄 [FALLBACK 2/2] Trying Perplexity Sonar Pro...`);
          
          try {
            const perplexityContent = await generateWithPerplexity(
              requestId,
              sanitizedSystemPrompt,
              sanitizedExtendedUserMessage,
              PERPLEXITY_TIMEOUT_MS
            );
            
            usedFallbackProvider = true;
            
            // Parse the Perplexity response with repair
            let cleanedContent = cleanupThesysContent(perplexityContent);
            c1Data = safeJSONParse(cleanedContent, requestId);
            
            console.log(`[${requestId}] ✅ [FALLBACK 2] Perplexity succeeded`);
            
          } catch (perplexityErr) {
            // All three providers failed
            console.error(`[${requestId}] ❌ ALL PROVIDERS FAILED:`);
            console.error(`[${requestId}]   - OpenAI GPT-5.2 (${OPENAI_TIMEOUT_MS/1000}s): ${errorMessage}`);
            console.error(`[${requestId}]   - Gemini Direct (${GEMINI_TIMEOUT_MS/1000}s): ${geminiErr instanceof Error ? geminiErr.message : String(geminiErr)}`);
            console.error(`[${requestId}]   - Perplexity (${PERPLEXITY_TIMEOUT_MS/1000}s): ${perplexityErr instanceof Error ? perplexityErr.message : String(perplexityErr)}`);
            throw new Error(`All AI providers failed. OpenAI: ${errorMessage}. Gemini: ${geminiErr instanceof Error ? geminiErr.message : String(geminiErr)}. Perplexity: ${perplexityErr instanceof Error ? perplexityErr.message : String(perplexityErr)}`);
          }
        }
      }

      // Process OpenAI response if we didn't use fallback
      if (!usedFallbackProvider && response) {
        let apiResponse: any;
        const responseText = await response.text();
        
        console.log("Raw API response (first 500 chars):", responseText.substring(0, 500));
        
        try {
          apiResponse = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse API response as JSON:", parseError);
          throw new Error(`Invalid JSON response from OpenAI: ${responseText.substring(0, 200)}`);
        }
      
        // Parse OpenAI-compatible response
        if (apiResponse.choices && apiResponse.choices[0]?.message?.content) {
          let content = apiResponse.choices[0].message.content;
          console.log("Message content (first 500 chars):", content.substring(0, 500));
          
          // Strip <content> tags if present (with any attributes and whitespace)
          content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
          
          // Decode HTML entities (multiple passes to handle nested encoding)
          let previousContent = '';
          let iterations = 0;
          while (content !== previousContent && iterations < 3) {
            previousContent = content;
            content = content
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&#39;/g, "'")
              .replace(/&#x27;/g, "'")
              .replace(/&apos;/g, "'");
            iterations++;
          }
          
          console.log("Content after cleanup (first 500 chars):", content.substring(0, 500));
          console.log("Content length after cleanup:", content.length);
          
          try {
            c1Data = JSON.parse(content);
            console.log("Successfully parsed C1 data");
            
            // Validate generated content matches requested subject
            try {
              const generatedTitle = (c1Data as any)?.component?.props?.children?.find?.((child: any) => 
                child?.component === 'Header'
              )?.props?.title || '';
              
              console.log(`[${requestId}] Generated title: "${generatedTitle}"`);
              console.log(`[${requestId}] Requested subject: "${subject}"`);
              
              // Check if generated content matches requested subject
              const subjectWords = subject.toLowerCase().split(/\s+/).filter(w => w.length > 3);
              const titleWords = generatedTitle.toLowerCase();
              const hasMatchingWords = subjectWords.some(word => titleWords.includes(word));
              
              if (!hasMatchingWords && subjectWords.length > 0 && generatedTitle.length > 0) {
                const errorMsg = `AI generated content about "${generatedTitle}" instead of "${subject}". This indicates an AI hallucination or prompt corruption.`;
                console.error(`[${requestId}] ⚠️ CONTENT MISMATCH: ${errorMsg}`);
                
                // Save failed status to dashboard and send admin alert
                await markDashboardFailed(adminSupabase as any, slug, errorMsg, requestId, user.email, subject, report_type);
                
                // Save failed status to report
                await adminSupabase
                  .from("report")
                  .upsert(
                    {
                      slug,
                      user_id: user.id,
                      tenant_id,
                      title: subject + " (Failed - Content Mismatch)",
                      content: null,
                      is_confidential,
                      status: 'failed',
                      error_message: errorMsg,
                      report_type: resolvedReportType || 'other',
                      updated_at: new Date().toISOString()
                    },
                    { onConflict: "slug" }
                  );
                
                throw new Error(errorMsg);
              } else {
                console.log(`[${requestId}] ✅ Content validation passed: title matches subject`);
              }
            } catch (validationError) {
              // If validation itself fails, log but don't stop the process
              if (validationError instanceof Error && validationError.message.includes('AI generated content about')) {
                throw validationError; // Re-throw content mismatch errors
              }
              console.warn(`[${requestId}] Content validation check failed (non-critical):`, validationError);
            }
          } catch (jsonError) {
            const error = jsonError as Error;
            console.error("Failed to parse content as JSON:", error.message);
            console.error("Content length:", content.length);
            
            // Try to identify where the parsing failed
            const match = error.message.match(/position (\d+)/);
            if (match) {
              const errorPos = parseInt(match[1]);
              const contextStart = Math.max(0, errorPos - 100);
              const contextEnd = Math.min(content.length, errorPos + 100);
              console.error("Content around error position:", content.substring(contextStart, contextEnd));
            }
            
            // Log last 500 chars to see if content was truncated
            console.error("Content end (last 500 chars):", content.substring(Math.max(0, content.length - 500)));
            
            // Check if the response appears to be truncated (unterminated string typically indicates this)
            const isTruncated = error.message.includes("Unterminated string") || 
                               error.message.includes("Unexpected end of JSON");
            
            let userFriendlyError = `Failed to parse AI response: ${error.message}`;
            if (isTruncated) {
              userFriendlyError = "The AI generated a response that was too large and got truncated. Please try reducing the 'Maximum Detail' setting or 'Chart Density' and generate again.";
            }
            
            // Save failed response to dashboard and send admin alert
            await markDashboardFailed(adminSupabase as any, slug, userFriendlyError, requestId, user.email, subject, report_type);
            
            throw new Error(userFriendlyError);
          }
        } else {
          console.error("Unexpected response structure:", JSON.stringify(apiResponse).substring(0, 500));
          throw new Error("Invalid response format from OpenAI");
        }
      } // End of if (!usedFallbackProvider && response)

      console.log("Analysis response received");

      // Post-process the response to replace any remaining placeholders
      let c1ResponseString = JSON.stringify(c1Data);
      for (const [placeholder, value] of Object.entries(substitutions)) {
        c1ResponseString = c1ResponseString.replace(new RegExp(placeholder.replace(/[{}]/g, '\\$&'), "g"), value);
      }
      processedC1Data = JSON.parse(c1ResponseString);
    } // End of if/else for generation strategy

    // Detect if response is in Thesys format (component tree structure)
    const isThesysFormat = processedC1Data && 
                          typeof processedC1Data === "object" && 
                          "component" in processedC1Data;

    let validationViolations: ValidationViolation[] = [];
    
    // Skip C1 validation for:
    // 1. Thesys format (component tree structure)
    // 2. Comparison reports (use different structure without demo_availability)
    const skipC1Validation = isThesysFormat || resolvedReportType === 'comparison';
    
    if (!skipC1Validation) {
      try {
        const validation = validateAndSanitizeC1Response(processedC1Data, {
          expectedOwnedLinkCount: securitySummary?.ownedLinks.length ?? 0,
        });
        processedC1Data = validation.data;
        validationViolations = validation.violations;
      } catch (validationError) {
        if (validationError instanceof ValidationError) {
          console.error("Analysis response failed validation", validationError.violations);
          await markDashboardFailed(adminSupabase as any, slug, validationError.message, requestId, user.email, subject, report_type);
          throw validationError;
        }

        throw validationError;
      }

      if (validationViolations.length > 0) {
        console.warn("Recoverable validation violations detected", validationViolations);
      }
    } else {
      const skipReason = isThesysFormat ? 'Thesys format detected' : 'Comparison report type';
      console.log(`[${requestId}] ℹ️ Skipping C1 validation (${skipReason})`);
    }
    
    // Log generation completion time
    const generationDuration = Date.now() - generationStartTime;
    console.log(`[${requestId}] ✅ AI generation completed in ${(generationDuration / 1000).toFixed(1)}s`);
    
    // Sanitize the final response to remove any banned analyst firm names (except when they're the subject)
    const { sanitizeObject } = await import('./banned-terms.ts');
    processedC1Data = sanitizeObject(processedC1Data, subject);
    console.log(`[${requestId}] ✅ Sanitized output (preserving subject: "${subject}")`);

    // Generate Innovation Models using Perplexity (parallel execution)
    console.log(`[${requestId}] 🚀 Generating innovation models with Perplexity...`);
    const innovationStartTime = Date.now();
    
    // Extract relevant data from report for analysis
    const reportSubject = subject || 'Technology Analysis';
    const subjectWords = reportSubject.split(/\s+vs\s+|\s+and\s+|\s*,\s*/i);
    const vendors = subjectWords.length > 1 ? subjectWords : [reportSubject, 'Market Leader', 'Challenger'];
    const theme = reportSubject;
    const capabilities = [`${reportSubject} Implementation`, `${reportSubject} Integration`, `${reportSubject} Management`];
    const features = [`Core ${reportSubject} Features`, `Advanced Analytics`, `User Experience`, `Security & Compliance`];
    const signals = [`${reportSubject} Market Trends`, `Innovation Indicators`, `Adoption Signals`];
    
    // Generate all innovation models in parallel for performance
    const innovationPromises = [
      // TechFit Map
      adminSupabase.functions.invoke('analyze-techfit', {
        body: { vendors: vendors.slice(0, 5), context: `${reportSubject} technology assessment` }
      }),
      
      // Signal Curve
      adminSupabase.functions.invoke('analyze-signal-curve', {
        body: { theme, region: 'UK', timeWindow: '12 months' }
      }),
      
      // Value Map
      adminSupabase.functions.invoke('analyze-value-map', {
        body: { options: vendors.slice(0, 5), context: `Value assessment for ${reportSubject}` }
      }),
      
      // Capability Ladder
      adminSupabase.functions.invoke('analyze-capability-ladder', {
        body: { capabilities, context: `Capability maturity for ${reportSubject}` }
      }),
      
      // Feature Priority Grid
      adminSupabase.functions.invoke('analyze-feature-priority', {
        body: { features, context: `Feature prioritisation for ${reportSubject}` }
      }),
      
      // Signal Horizon
      adminSupabase.functions.invoke('analyze-signal-horizon', {
        body: { signals, context: `Future trends and signals for ${reportSubject}` }
      })
    ];
    
    try {
      const innovationResults = await Promise.all(innovationPromises);
      const innovationDuration = Date.now() - innovationStartTime;
      console.log(`[${requestId}] ✅ Innovation models generated in ${(innovationDuration / 1000).toFixed(1)}s`);
      
      // Create innovation model components with UK English explanations
      const innovationModels = [];
      
      // TechFit Map
      if (innovationResults[0]?.data && !innovationResults[0]?.error) {
        innovationModels.push({
          component: 'TechFitMap',
          data: innovationResults[0].data.vendors || [],
          xLabel: innovationResults[0].data.axis?.x_label || 'Customer Proof',
          yLabel: innovationResults[0].data.axis?.y_label || 'Execution Strength',
          title: `${reportSubject} Technology Fit Analysis`,
          showExplanation: true
        });
      }
      
      // Signal Curve
      if (innovationResults[1]?.data && !innovationResults[1]?.error) {
        innovationModels.push({
          component: 'SignalCurve',
          data: innovationResults[1].data.points || [],
          theme: reportSubject,
          showExplanation: true
        });
      }
      
      // Value Map
      if (innovationResults[2]?.data && !innovationResults[2]?.error) {
        innovationModels.push({
          component: 'ValueMap',
          data: innovationResults[2].data.options || [],
          showExplanation: true
        });
      }
      
      // Capability Ladder
      if (innovationResults[3]?.data && !innovationResults[3]?.error) {
        innovationModels.push({
          component: 'CapabilityLadder',
          data: innovationResults[3].data.capabilities || [],
          title: `${reportSubject} Capability Maturity`,
          showExplanation: true
        });
      }
      
      // Feature Priority Grid
      if (innovationResults[4]?.data && !innovationResults[4]?.error) {
        innovationModels.push({
          component: 'FeaturePriorityGrid',
          data: innovationResults[4].data.features || [],
          showExplanation: true
        });
      }
      
      // Signal Horizon
      if (innovationResults[5]?.data && !innovationResults[5]?.error) {
        innovationModels.push({
          component: 'SignalHorizon',
          data: innovationResults[5].data.signals || [],
          showExplanation: true
        });
      }
      
      // Generate Implementation Gantt Chart for practice assessments
      const today = new Date();
      const startDate = today.toISOString().split('T')[0];
      const phases = [
        {
          name: 'Discovery & Assessment',
          start: startDate,
          end: new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          color: '#3b82f6'
        },
        {
          name: 'Planning & Design',
          start: new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: new Date(today.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          color: '#8b5cf6'
        },
        {
          name: 'Implementation',
          start: new Date(today.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: new Date(today.getTime() + 84 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          color: '#10b981'
        },
        {
          name: 'Testing & Validation',
          start: new Date(today.getTime() + 84 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: new Date(today.getTime() + 105 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          color: '#f59e0b'
        },
        {
          name: 'Deployment & Optimisation',
          start: new Date(today.getTime() + 105 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: new Date(today.getTime() + 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          color: '#ef4444'
        }
      ];
      
      const milestones = [
        {
          name: 'Assessment Complete',
          date: new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          type: 'checkpoint'
        },
        {
          name: 'Design Approved',
          date: new Date(today.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          type: 'decision'
        },
        {
          name: 'Go-Live',
          date: new Date(today.getTime() + 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          type: 'release'
        }
      ];
      
      innovationModels.push({
        component: 'GanttChart',
        title: `${reportSubject} Implementation Roadmap`,
        description: 'Recommended timeline for successful implementation based on best practices',
        phases,
        milestones,
        startDate,
        endDate: new Date(today.getTime() + 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        showExplanation: true
      });
      
      // Distribute innovation models throughout the report content
      if (innovationModels.length > 0 && typeof processedC1Data === 'object' && processedC1Data !== null) {
        // Insert innovation models at strategic points in the report
        if (!processedC1Data.innovation_analysis) {
          processedC1Data.innovation_analysis = {};
        }
        
        // Add a dedicated innovation section
        processedC1Data.innovation_analysis = {
          title: 'Innovation & Strategic Analysis',
          subtitle: 'Advanced analytical models powered by real-time market intelligence',
          models: innovationModels
        };
        
        console.log(`[${requestId}] ✅ Added ${innovationModels.length} innovation models to report`);
      }
    } catch (innovationError) {
      console.error(`[${requestId}] ⚠️ Innovation model generation failed:`, innovationError);
      // Continue with report generation even if innovation models fail
    }

    // Update final progress
    await adminSupabase
      .from('report_progress')
      .upsert({
        slug,
        stage: 'complete',
        progress: 100,
        current_section: 'Report complete',
        sections_complete: isMaximumDetail ? sections.length : 1,
        sections_total: isMaximumDetail ? sections.length : 1,
        charts_generated: (processedC1Data?.charts?.length || 0) + (processedC1Data?.innovation_analysis?.models?.length || 0),
        estimated_time_remaining: 0,
        updated_at: new Date().toISOString()
      });
    
    // Inject partners data into the response
    if (selectedPartners.length > 0) {
      const partnersData = selectedPartners.map(p => ({
        name: p.name,
        category: p.category || undefined,
        summary: p.description || undefined,
        website_url: p.website_url || undefined,
        tags: p.tags || [],
        tier: p.category || undefined,
        sponsored: p.sponsored || false,
        offering: undefined,
        impact: p.description || undefined,
      }));

      // Ensure the c1_response has a partners section
      if (typeof processedC1Data === 'object' && processedC1Data !== null) {
        processedC1Data.partners = {
          items: partnersData,
          summary: `${partnersData.length} strategic partners have been identified based on the analysis context.`
        };
      }
    }

    // Fetch and inject active advertisements
    const { data: activeAds } = await adminSupabase
      .from("advertisements")
      .select("*")
      .eq("is_active", true)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(3);

    if (activeAds && activeAds.length > 0) {
      if (typeof processedC1Data === 'object' && processedC1Data !== null) {
        processedC1Data.advertisements = activeAds.map((ad: any) => ({
          id: ad.id,
          title: ad.title,
          description: ad.description,
          image_url: ad.image_url,
          link_url: ad.link_url,
          placement: ad.placement,
        }));
      }
    }
    
    // Inject wizard component mappings if present
    if (wizardComponentMappings.length > 0 && form_data) {
      console.log(`[${requestId}] Injecting wizard component mappings`);
      if (typeof processedC1Data === 'object' && processedC1Data !== null) {
        // Initialize meta object if it doesn't exist
        if (!processedC1Data.meta) {
          processedC1Data.meta = {};
        }
        
        // Store wizard metadata
        processedC1Data.meta.wizard_id = wizard_id;
        processedC1Data.meta.form_data = form_data;
        processedC1Data.meta.components = wizardComponentMappings;
        
        console.log(`[${requestId}] Added ${wizardComponentMappings.length} wizard components to report metadata`);
      }
    }

    // CRITICAL: Validate processedC1Data before saving
    if (!processedC1Data || typeof processedC1Data !== 'object') {
      const errorMsg = 'Report generation failed: AI returned null or invalid data structure';
      console.error(`[${requestId}] ${errorMsg}`);
      
      // Save failed status to report table
      await adminSupabase
        .from("report")
        .upsert(
          {
            slug,
            user_id: user.id,
            tenant_id,
            title: subject + " (Failed)",
            content: null,
            is_confidential,
            status: 'failed',
            error_message: errorMsg,
            report_type: resolvedReportType || 'other',
            updated_at: new Date().toISOString()
          },
          { onConflict: "slug" }
        );
      
      // Send admin alert
      try {
        const { data: profile } = await adminSupabase
          .from('user_profiles')
          .select('company_name')
          .eq('user_id', user.id)
          .single();
        
        await adminSupabase.functions.invoke('send-admin-alert', {
          body: {
            reportSlug: slug,
            userEmail: user.email,
            userName: profile?.company_name || user.email,
            reportTitle: subject,
            errorMessage: errorMsg,
            reportType: resolvedReportType,
            requestId
          }
        });
      } catch (alertError) {
        console.error(`[${requestId}] Failed to send admin alert:`, alertError);
      }
      
      throw new Error(errorMsg);
    }
    
    // Check for error structure in AI response
    if ('error' in processedC1Data && typeof processedC1Data.error === 'string') {
      const errorMsg = `Report generation failed: ${processedC1Data.error}`;
      console.error(`[${requestId}] ${errorMsg}`);
      
      // Save failed status
      await adminSupabase
        .from("report")
        .upsert(
          {
            slug,
            user_id: user.id,
            tenant_id,
            title: subject + " (Failed)",
            content: null,
            is_confidential,
            status: 'failed',
            error_message: processedC1Data.error,
            report_type: resolvedReportType || 'other',
            updated_at: new Date().toISOString()
          },
          { onConflict: "slug" }
        );
      
      throw new Error(errorMsg);
    }
    
    // Validation already done above - C1 format validated at line ~3538, Thesys handled separately
    console.log(`[${requestId}] Report format validated successfully`);

    console.log(`[${requestId}] ✅ Content validation passed`);

    // ⚡ DETECT CONTENT CONTAMINATION
    const { detectContentContamination } = await import('./report-type-validator.ts');
    const contaminationCheck = detectContentContamination(
      processedC1Data,
      subject
    );

    if (contaminationCheck.isContaminated) {
      console.error(`[${requestId}] ⚠️ CONTAMINATION DETECTED:`, {
        contaminants: contaminationCheck.contaminants,
        confidence: contaminationCheck.confidence,
        details: contaminationCheck.details
      });
      
      // Flag for admin review
      try {
        await adminSupabase
          .from("report")
          .update({
            needs_regeneration: true
          })
          .eq("slug", slug);
      } catch (flagError) {
        console.warn(`[${requestId}] Could not flag contaminated report:`, flagError);
      }
      
      // If high confidence contamination on first attempt, fail fast
      if (contaminationCheck.confidence === 'high') {
        const errorMsg = `⚠️ Content contamination detected: ${contaminationCheck.details}. This report contains references to ${contaminationCheck.contaminants.join(', ')} instead of focusing on ${subject}.`;
        console.error(`[${requestId}] ${errorMsg}`);
        throw new Error(errorMsg);
      }
    } else {
      console.log(`[${requestId}] ✅ No contamination detected`);
    }

    // Calculate credits used
    const baseCredits = 1;
    const totalCreditsUsed = Math.ceil(baseCredits);

    // Prepare report metadata for tracking
    const reportMetadata = {
      detail_level: detail_level || null,
      credits_used: totalCreditsUsed,
      control_frame_version: selectedControlFrameTemplate?.version || null,
    };

    console.log("Report metadata:", reportMetadata);

    // Upsert dashboard - always set current user as owner
    const { error: upsertError } = await adminSupabase
      .from("dashboard")
      .upsert(
        {
          slug,
          hash,
          c1_response: processedC1Data,
          prompt_sha256: activePrompt.sha256,
          prompt_version: activePrompt.version,
          tenant_id,
          owner_id: user.id, // Always set to current user
          is_confidential,
          updated_at: new Date().toISOString()
        },
        { onConflict: "slug" }
      );

    if (upsertError) throw upsertError;

    // Also save to report table for the Reports page
    console.log(`[${requestId}] Saving report to report table`);
    
    // Extract title from the processed data
    let reportTitle = subject;
    try {
      if (processedC1Data?.component?.props?.children) {
        const header = processedC1Data.component.props.children.find((child: any) => 
          child?.component === 'Header'
        );
        if (header?.props?.title) {
          reportTitle = header.props.title;
        }
      }
    } catch (e) {
      console.log(`[${requestId}] Could not extract title from report, using subject`);
    }

    // Check for existing report to track regeneration
    const { data: existingReport } = await adminSupabase
      .from("report")
      .select("slug, original_slug, generation_count, report_type, wizard_id, content, id")
      .eq("slug", slug)
      .maybeSingle();

    let originalSlug = slug;
    let generationCount = 1;

    if (existingReport) {
      // This is a regeneration
      originalSlug = existingReport.original_slug || existingReport.slug;
      generationCount = (existingReport.generation_count || 1) + 1;
      console.log(`[${requestId}] 🔄 Regenerating report #${generationCount} (original: ${originalSlug})`);
      
      // ⚡ CRITICAL: Validate and correct report_type on regeneration
      console.log(`[${requestId}] 🔍 Validating report type...`);
      
      // Strategy 1: If has wizard_id, validate against wizard
      if (existingReport.wizard_id) {
        console.log(`[${requestId}] 🔍 Validating report_type against wizard...`);
        const validation = await validateAndCorrectReportType(
          adminSupabase,
          existingReport,
          requestId
        );
        
        if (!validation.isValid && validation.correctedType) {
          console.warn(`[${requestId}] ⚠️ Correcting report_type: ${existingReport.report_type} → ${validation.correctedType}`);
          await updateReportType(
            adminSupabase,
            existingReport.id,
            validation.correctedType,
            requestId
          );
          resolvedReportType = validation.correctedType;
        }
      } 
      // Strategy 2: If no wizard_id, validate against slug prefix
      else {
        const slugPrefix = slug.split('-')[0].toLowerCase();
        const expectedTypes: Record<string, string> = {
          'technology': 'technology',
          'vendor': 'vendor',
          'practice': 'practice',
          'comparison': 'comparison',
          'accountancy': 'practice',
          'agile': 'practice'
        };
        
        const expectedType = expectedTypes[slugPrefix] || 'other';
        if (existingReport.report_type !== expectedType) {
          console.warn(`[${requestId}] ⚠️ Slug-based correction: ${existingReport.report_type} → ${expectedType}`);
          await updateReportType(
            adminSupabase,
            existingReport.id,
            expectedType,
            requestId
          );
          resolvedReportType = expectedType;
        }
      }
    } else {
      console.log(`[${requestId}] 🆕 Creating new report (first generation)`);
    }

    const { error: reportError } = await adminSupabase
      .from("report")
      .upsert(
        {
          slug,
          user_id: user.id,
          tenant_id,
          title: reportTitle,
          content: processedC1Data,
          is_confidential,
          is_public: false, // 🔒 PRIVATE BY DEFAULT
          status: 'published', // ✅ Mark as published when content exists
          original_slug: originalSlug,
          generation_count: generationCount,
          credits_used: totalCreditsUsed,
          detail_level: detail_level || null,
          control_frame_version: selectedControlFrameTemplate?.version || null,
          report_type: resolvedReportType || 'other',
          updated_at: new Date().toISOString()
        },
        { onConflict: "slug" }
      );
    
    console.log(`[${requestId}] ✓ Report status set to 'published'`);

    if (reportError) {
      console.error(`[${requestId}] Failed to save to report table:`, reportError);
      // Don't throw - dashboard save succeeded, this is secondary
    } else {
      console.log(`[${requestId}] Successfully saved to report table`);
      
      // Log audit trail for report creation/regeneration
      const auditAction = generationCount > 1 ? 'regenerated' : 'created';
      console.log(`[${requestId}] Logging audit trail: ${auditAction}`);
      
      try {
        await adminSupabase.rpc('log_report_action', {
          _report_id: slug, // Using slug as report_id since we don't have id yet
          _report_slug: slug,
          _user_id: user.id,
          _action: auditAction,
          _changes: generationCount > 1 ? { generation_count: generationCount } : {},
          _metadata: {
            report_type: resolvedReportType,
            generation_count: generationCount,
            original_slug: originalSlug,
            control_frame_version: selectedControlFrameTemplate?.version,
          }
        });
        console.log(`[${requestId}] Audit trail logged successfully`);
      } catch (auditError) {
        console.error(`[${requestId}] Failed to log audit trail:`, auditError);
        // Don't throw - this is non-critical
      }
    }

    // Track analytics
    console.log(`[${requestId}] Tracking analytics event for user ${user.id}`);
    await adminSupabase.from("analytics_event").insert({
      tenant_id,
      user_id: user.id,
      event: "dashboard_built",
      report_slug: slug,
      meta: { cache_hit: false, prompt_version: activePrompt.version }
    });

     const duration = Date.now() - requestStart;
    console.log(`[${requestId}] ========== Report build completed successfully in ${duration}ms ==========`);
    console.log(`[${requestId}] Report details: slug=${slug}, user=${user.email}, credits=${totalCreditsUsed}`);

    // Update dashboard with completed results
    console.log(`[${requestId}] Updating dashboard with completed report`);
    await adminSupabase
      .from("dashboard")
      .update({
        c1_response: processedC1Data,
        processing_status: 'completed',
        processing_error: null,
        hash,
      })
      .eq('slug', slug);

    // Update progress tracker to complete
    console.log(`[${requestId}] Updating progress tracker to complete`);
    await adminSupabase
      .from("report_progress")
      .update({
        stage: 'complete',
        progress: 100,
        current_section: 'Report generation complete',
        updated_at: new Date().toISOString(),
      })
      .eq('slug', slug);

    console.log(`[${requestId}] Background processing complete!`);
    
    // Send success notification to user
    try {
      console.log(`[${requestId}] Sending completion notification to user: ${user.email}`);
      await adminSupabase.functions.invoke('send-report-notification', {
        body: {
          reportSlug: slug,
          userEmail: user.email,
          reportTitle,
          reportType: resolvedReportType
        }
      });
    } catch (notifError) {
      console.error(`[${requestId}] Failed to send notification (non-critical):`, notifError);
      // Don't fail the build if notification fails
    }
    // Return success response after completion
    const totalDuration = Date.now() - requestStart;
    console.log(`[${requestId}] ✅ Report generation completed successfully in ${(totalDuration / 1000).toFixed(1)}s`);
    
    return new Response(
      JSON.stringify({
        slug,
        status: 'completed',
        message: 'Report generation completed successfully.',
        duration_seconds: Math.round(totalDuration / 1000)
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
    
    } catch (generationError) {
      // Error handler for generation - ensures dashboard is marked as failed
      const errorMessage = generationError instanceof Error 
        ? generationError.message 
        : String(generationError);
      console.error(`[${requestId}] ❌ Report generation failed:`, errorMessage);
      
      // Mark dashboard as failed
      try {
        await markDashboardFailed(
          adminSupabase as any, 
          slug, 
          `[GENERATION_ERROR] ${errorMessage}`, 
          requestId, 
          user?.email, 
          subject, 
          report_type
        );
      } catch (markError) {
        console.error(`[${requestId}] Failed to mark dashboard as failed:`, markError);
      }
      
      // Return error response
      return new Response(
        JSON.stringify({
          slug,
          status: 'failed',
          error: errorMessage
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }
    
  } catch (error) {
    const duration = Date.now() - requestStart;
    console.error(`[${requestId}] ========== BUILD FAILED after ${duration}ms ==========`);
    console.error(`[${requestId}] Error type: ${error?.constructor?.name || typeof error}`);
    console.error(`[${requestId}] Error details:`, error);
    
    // Extract HTTP status code from error message if present
    let httpStatusCode: number | null = null;
    const statusMatch = error?.message?.match(/HTTP (\d{3})/);
    if (statusMatch) {
      httpStatusCode = parseInt(statusMatch[1]);
    }
    
    // Log stack trace if available
    if (error instanceof Error && error.stack) {
      console.error(`[${requestId}] Stack trace:`, error.stack);
    }
    
    // Log user context for debugging
    console.error(`[${requestId}] User context: ${user?.email || 'unknown'} (${user?.id || 'unknown'})`);

    // Log error to database with enhanced diagnostics
    await logEdgeFunctionError({
      functionName: 'build',
      error,
      requestId,
      userId: user?.id,
      metadata: {
        slug,
        subject,
        duration_ms: duration,
        user_email: user?.email,
        report_type: reportType,
        // Enhanced diagnostic info
        http_status_code: httpStatusCode,
        request_timestamp: new Date(requestStart).toISOString(),
        detail_level: detail_level || null,
        report_mode: hybrid_mode ? 'hybrid' : customization?.enable_chunked_generation ? 'chunked' : 'standard',
        has_control_frame: !!controlFrame,
        error_category: httpStatusCode 
          ? (httpStatusCode >= 500 ? 'server_error' : httpStatusCode === 429 ? 'rate_limit' : 'client_error')
          : 'unknown',
      }
    });

    const errorMessage = (() => {
      if (error instanceof Error) {
        return error.message;
      }

      if (typeof error === "object" && error !== null) {
        const maybeMessage = (error as { message?: unknown }).message;
        if (typeof maybeMessage === "string" && maybeMessage.trim().length > 0) {
          return maybeMessage;
        }

        try {
          return JSON.stringify(error);
        } catch (_jsonError) {
          // fall through to default message below
        }
      }

      if (typeof error === "string" && error.trim().length > 0) {
        return error;
      }

      return "Unknown error";
    })();

    // CRITICAL: Mark dashboard as failed so users don't get stuck in processing state
    try {
      await markDashboardFailed(
        adminSupabase as any,
        slug,
        `[FATAL_ERROR] ${errorMessage}`,
        requestId,
        user?.email,
        subject,
        reportType
      );
      console.log(`[${requestId}] ✅ Marked dashboard as failed after catastrophic error`);
    } catch (markError) {
      console.error(`[${requestId}] ❌ Failed to mark dashboard as failed:`, markError);
    }

    return respond(500, { error: errorMessage });
  }
});
