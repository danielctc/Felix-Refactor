/**
 * Hybrid AI Content Generation
 * Main generation pipeline with multi-provider fallback
 */

import { buildThesysMessages } from '../control-frame.ts';
import { generateContentIsolationInstructions } from '../report-type-validator.ts';
import { 
  OPENAI_API_URL, 
  OPENAI_MODEL, 
  OPENAI_TIMEOUT_MS, 
  GEMINI_TIMEOUT_MS, 
  PERPLEXITY_TIMEOUT_MS 
} from '../config.ts';
import { fetchWithTimeout, cleanupThesysContent, safeJSONParse } from '../utils/index.ts';
import { generateWithGemini, generateWithPerplexity, generateChartsWithPerplexity } from '../providers/index.ts';
import { 
  countV2Charts, 
  countPlaceholders, 
  findAllPlaceholders, 
  mergeContentAndCharts, 
  processAdoptionCurvesData 
} from '../generation/index.ts';
import type { HybridGenerationOptions, ComparisonOptimizations } from '../types.ts';

/**
 * Detect number of vendors in comparison report subject
 */
export function detectVendorCount(subject: string): number {
  const vsMatches = subject.toLowerCase().split(/\s+vs\.?\s+/).length;
  const commaItems = subject.split(',').length;
  return Math.max(vsMatches, commaItems);
}

/**
 * Get optimized settings for comparison reports based on vendor count
 */
export function getComparisonOptimizations(vendorCount: number): ComparisonOptimizations {
  if (vendorCount >= 4) {
    return {
      timeoutMs: 120000,
      retries: 1,
      chartCount: 15,
      useLiteMode: true
    };
  } else if (vendorCount >= 3) {
    return {
      timeoutMs: 150000,
      retries: 1,
      chartCount: 20,
      useLiteMode: false
    };
  }
  return {
    timeoutMs: 180000,
    retries: 2,
    chartCount: 25,
    useLiteMode: false
  };
}

/**
 * Hybrid AI Content Generation - Gemini PRIMARY, OpenAI fallback, Perplexity for charts
 */
export async function generateWithHybridAI(options: HybridGenerationOptions): Promise<any> {
  const { requestId, subject, report_type, expectedChartCount, userMessage, controlFrame, detailLevel } = options;
  const startTime = Date.now();
  
  console.log(`[${requestId}] 🔄 Starting Gemini-primary generation (non-premium)`);
  console.log(`[${requestId}] 📋 Model priority: Gemini (primary) -> OpenAI (fallback) -> Perplexity (last resort)`);
  
  // Get optimized settings for comparison reports
  const isComparison = report_type === 'comparison';
  const vendorCount = isComparison ? detectVendorCount(subject) : 0;
  const comparisonOpts = isComparison ? getComparisonOptimizations(vendorCount) : null;
  
  if (isComparison) {
    console.log(`[${requestId}] 📊 Comparison report detected: ${vendorCount} vendors`);
    console.log(`[${requestId}] ⚡ Using optimized settings: timeout=${comparisonOpts!.timeoutMs / 1000}s, retries=${comparisonOpts!.retries}, liteMode=${comparisonOpts!.useLiteMode}`);
  }
  
  try {
    // ========== PHASE 1: Gemini PRIMARY for Content ==========
    const contentStartTime = Date.now();
    
    const isolationInstructions = generateContentIsolationInstructions(subject);
    console.log(`[${requestId}] 🛡️ Added content isolation instructions for subject: "${subject}"`);

    // LEAN REPORT TYPE FOCUS - single line directives (UK English, no weasel words)
    const reportTypeFocusMap: Record<string, string> = {
      technology: "Analyse technical architecture, performance benchmarks, and implementation requirements. State capabilities directly.",
      vendor: "Evaluate pricing, support quality, and total cost of ownership. Use specific figures and facts.",
      comparison: "Compare solutions directly across features, pricing, and performance. Include TechFitMap and ValueMap components.",
      practice: "Document proven implementation patterns and actionable recommendations. Be prescriptive, not suggestive."
    };

    const reportTypeFocus = reportTypeFocusMap[report_type] || reportTypeFocusMap.technology;
    
    // Use adjusted chart count for comparisons
    const adjustedChartCount = comparisonOpts?.chartCount || expectedChartCount;
    
    // Dynamic token limits by detail level
    const TOKEN_LIMITS: Record<string, number> = {
      brief: 4096,
      balanced: 8192,
      comprehensive: 12288
    };
    const maxTokens = TOKEN_LIMITS[detailLevel || 'balanced'] || 8192;
    
    // LEAN SYSTEM PROMPT (~800 chars) - strict UK English, banned weasel words
    const contentSystemPrompt = `You are a technical analyst. Write in strict UK English.

REPORT: ${report_type} analysis of "${subject}"
OUTPUT: Valid JSON (Thesys component tree)
CHARTS: ${adjustedChartCount} charts (RadarChartV2, BarChartV2, LineChartV2, PieChartV2)

UK ENGLISH (mandatory):
- colour, organisation, behaviour, analyse, optimise, recognise
- Currency: £ (GBP), Dates: DD/MM/YYYY
- Numbers: K/M notation (£25K, 1.5M users)

BANNED WEASEL WORDS (never use):
may, might, could, perhaps, potentially, up to, approximately, around, some, many, various, often, typically, generally, usually

Write with certainty. State facts directly. No hedging.

FORBIDDEN:
- Fictional case studies or customer names
- Analyst firms (Gartner, Forrester, IDC)
- Placeholder text

FOCUS: ${reportTypeFocus}

${isolationInstructions}`;

    const contentMessages = buildThesysMessages(
      contentSystemPrompt,
      controlFrame,
      userMessage
    );
    
    console.log(`[${requestId}] 📝 Using lean prompt (${contentSystemPrompt.length} chars) with ${maxTokens} max tokens for ${detailLevel || 'balanced'} detail`);
    
    let contentJSON: any;
    let contentDuration: number;
    let usedProvider = 'gemini';
    
    // ========== PRIMARY: Try Google Gemini first ==========
    try {
      console.log(`[${requestId}] 🚀 [PRIMARY] Attempting Google Gemini for content generation...`);
      
      const geminiStartTime = Date.now();
      const geminiContent = await generateWithGemini(
        requestId,
        contentSystemPrompt,
        userMessage,
        GEMINI_TIMEOUT_MS
      );
      
      let cleanedContent = cleanupThesysContent(geminiContent);
      contentJSON = safeJSONParse(cleanedContent, requestId);
      contentDuration = Date.now() - geminiStartTime;
      
      console.log(`[${requestId}] ✅ [PRIMARY] Gemini content generation complete (${(contentDuration / 1000).toFixed(1)}s)`);
      
    } catch (geminiError: any) {
      // Gemini failed - try OpenAI as fallback
      console.warn(`[${requestId}] ⚠️ [PRIMARY] Gemini failed: ${geminiError.message}`);
      console.log(`[${requestId}] 🔄 [FALLBACK CHAIN] Gemini (90s) -> OpenAI (60s) -> Perplexity (120s)`);
      
      usedProvider = 'openai';
      
      const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
      
      if (OPENAI_API_KEY) {
        try {
          console.log(`[${requestId}] 🔄 [FALLBACK 1/2] Trying OpenAI GPT-5...`);
          
          const contentPayload = {
            model: OPENAI_MODEL,
            messages: contentMessages,
            response_format: { type: "json_object" },
            max_completion_tokens: maxTokens
          };
          
          const openaiStartTime = Date.now();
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
            OPENAI_TIMEOUT_MS,
            requestId,
            0
          );
          
          if (!contentResponse.ok) {
            const errorText = await contentResponse.text();
            throw new Error(`OpenAI API error: ${contentResponse.status} - ${errorText.slice(0, 200)}`);
          }
          
          const responseText = await contentResponse.text();
          const contentData = JSON.parse(responseText);
          
          if (!contentData.choices?.[0]?.message) {
            throw new Error('Invalid response structure from OpenAI');
          }
          
          let content = contentData.choices[0].message.content;
          content = cleanupThesysContent(content);
          
          contentJSON = JSON.parse(content);
          contentDuration = Date.now() - openaiStartTime;
          
          console.log(`[${requestId}] ✅ [FALLBACK 1] OpenAI succeeded in ${(contentDuration / 1000).toFixed(1)}s`);
          
        } catch (openaiError: any) {
          console.warn(`[${requestId}] ⚠️ [FALLBACK 1] OpenAI failed: ${openaiError.message}`);
          
          // Try Perplexity as last resort
          console.log(`[${requestId}] 🔄 [FALLBACK 2/2] Trying Perplexity Sonar Pro...`);
          usedProvider = 'perplexity';
          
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
          } catch (perplexityError: any) {
            console.error(`[${requestId}] ❌ ALL PROVIDERS FAILED:`);
            console.error(`[${requestId}]   - Gemini (90s): ${geminiError.message}`);
            console.error(`[${requestId}]   - OpenAI (60s): ${openaiError.message}`);
            console.error(`[${requestId}]   - Perplexity (120s): ${perplexityError.message}`);
            throw new Error(`All AI providers failed. Gemini: ${geminiError.message}. OpenAI: ${openaiError.message}. Perplexity: ${perplexityError.message}`);
          }
        }
      } else {
        // No OpenAI key, try Perplexity directly
        console.log(`[${requestId}] 🔄 [FALLBACK] No OpenAI key, trying Perplexity...`);
        usedProvider = 'perplexity';
        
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
          
          console.log(`[${requestId}] ✅ Perplexity succeeded in ${(contentDuration / 1000).toFixed(1)}s`);
        } catch (perplexityError: any) {
          console.error(`[${requestId}] ❌ ALL PROVIDERS FAILED:`);
          console.error(`[${requestId}]   - Gemini: ${geminiError.message}`);
          console.error(`[${requestId}]   - Perplexity: ${perplexityError.message}`);
          throw new Error(`All AI providers failed. Gemini: ${geminiError.message}. Perplexity: ${perplexityError.message}`);
        }
      }
    }
    
    console.log(`[${requestId}] ✅ Content generation complete using ${usedProvider} (${(contentDuration / 1000).toFixed(1)}s)`);
    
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

        const charts = await generateChartsWithPerplexity(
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
      } catch (chartError: any) {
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
    
  } catch (error: any) {
    const totalDuration = Date.now() - startTime;
    console.error(`[${requestId}] ❌ Hybrid generation failed after ${(totalDuration / 1000).toFixed(1)}s:`, error.message);
    throw error;
  }
}
