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
    
    // LEAN SYSTEM PROMPT - strict UK English, structured JSON output format
    const contentSystemPrompt = `You are a technical analyst. Write in strict UK English.

REPORT: ${report_type} analysis of "${subject}"
OUTPUT: Valid JSON using the STRUCTURED REPORT FORMAT (see below)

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

${isolationInstructions}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STRUCTURED REPORT FORMAT (MANDATORY)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Your response MUST be a JSON object with this structure:

{
  "reportTitle": "Title of the Report",
  "executive_summary": "A comprehensive executive summary paragraph...",
  "meta": {
    "generated_at": "ISO8601 timestamp",
    "report_type": "${report_type}",
    "subject": "${subject}"
  },
  "signalCurve": [
    { "t": 1, "stage": "Experimentation", "value": 20 },
    { "t": 2, "stage": "Early Growth", "value": 45 },
    { "t": 3, "stage": "Peak Hype", "value": 85 },
    { "t": 4, "stage": "Reality Check", "value": 40 },
    { "t": 5, "stage": "Maturity", "value": 65 }
  ],
  "signalHorizon": [
    { "name": "Emerging Signal 1", "socialMomentum": 75, "llmCuriosity": 60, "confidence": 80 },
    { "name": "Emerging Signal 2", "socialMomentum": 50, "llmCuriosity": 85, "confidence": 70 },
    { "name": "Emerging Signal 3", "socialMomentum": 90, "llmCuriosity": 40, "confidence": 65 }
  ],
  "techFitMap": [
    { "vendor": "Vendor Name", "x": 75, "y": 80 }
  ],
  "valueMap": [
    { "name": "Initiative Name", "ease": 70, "impact": 85, "traction": 60 }
  ],
  "adoptionCurves": {
    "technology": "Subject Name",
    "currentStage": "early_adopters",
    "stageConfidence": 75,
    "maturityScore": 35,
    "adoptionVelocity": "moderate",
    "marketPenetration": 12,
    "indicators": {
      "innovationSignals": ["Signal 1", "Signal 2"],
      "marketSignals": ["Market trend 1", "Market trend 2"],
      "competitiveSignals": ["Competitor move 1", "Competitor move 2"]
    },
    "reasoning": "Explanation of why this adoption stage was selected based on market evidence...",
    "dataPoints": {
      "sCurve": [
        { "stage": "Innovators", "value": 2 },
        { "stage": "Early Adopters", "value": 15 },
        { "stage": "Early Majority", "value": 50 },
        { "stage": "Late Majority", "value": 84 },
        { "stage": "Laggards", "value": 100 }
      ],
      "bellCurve": [
        { "stage": "Innovators", "value": 2.5 },
        { "stage": "Early Adopters", "value": 13.5 },
        { "stage": "Early Majority", "value": 34 },
        { "stage": "Late Majority", "value": 34 },
        { "stage": "Laggards", "value": 16 }
      ]
    }
  },
  "featurePriorityGrid": [
    { "feature": "Must Have Feature", "importance": 95, "delight": 40 },
    { "feature": "Delighter Feature", "importance": 30, "delight": 90 },
    { "feature": "Linear Feature", "importance": 60, "delight": 60 }
  ],
  "capabilityLadder": [
    { "capability": "Level 1 - Initial/Ad-hoc", "score": 20, "description": "Processes are unpredictable and reactive" },
    { "capability": "Level 2 - Repeatable", "score": 40, "description": "Basic processes established, success can be repeated" },
    { "capability": "Level 3 - Defined", "score": 60, "description": "Processes are documented and standardized" },
    { "capability": "Level 4 - Managed", "score": 75, "description": "Processes are measured and controlled" },
    { "capability": "Level 5 - Optimizing", "score": 90, "description": "Continuous improvement through innovation" }
  ],
  "sections": [
    {
      "title": "Section Title",
      "content": "Detailed markdown content for this section...",
      "charts": [
        {
          "chartType": "bar|pie|line|radar|area",
          "title": "Chart Title",
          "data": [
            { "name": "Category 1", "value": 100 },
            { "name": "Category 2", "value": 200 }
          ]
        }
      ]
    }
  ],
  "innovation_analysis": {
    "summary": "Innovation analysis summary - a paragraph describing the overall innovation landscape...",
    "opportunities": ["Opportunity 1", "Opportunity 2", "Opportunity 3"],
    "risks": ["Risk 1", "Risk 2", "Risk 3"],
    "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
  },
  "demo_availability": {
    "available": true|false,
    "access_steps": "How to access demo...",
    "evidence": [{"summary": "...", "source": "...", "permalink": "URL", "last_verified": "ISO8601"}]
  }
}

SIGNAL CHARTS (MANDATORY FOR ALL REPORT TYPES):
- signalCurve: Shows technology/subject maturity journey (5 stages: Experimentation -> Early Growth -> Peak Hype -> Reality Check -> Maturity). Value represents expectation level (0-100).
- signalHorizon: Maps 3-6 emerging signals/themes by socialMomentum (0-100, community buzz) vs llmCuriosity (0-100, AI query volume) with confidence (0-100). Place signals in different quadrants.

VENDOR/COMPARISON CHARTS (for vendor and comparison reports):
- techFitMap: Position vendors by x (Customer Proof, 0-100) and y (Execution Strength, 0-100)
- valueMap: Position initiatives by ease (0-100), impact (0-100), and traction (0-100)
- featurePriorityGrid: Map features by importance (0-100) vs delight (0-100) using Kano model

TECHNOLOGY/EVALUATION CHARTS (for technology and evaluation reports):
- adoptionCurves: Rogers Diffusion of Innovation analysis with S-curve and bell curve data, current stage (innovators/early_adopters/early_majority/late_majority/laggards), indicators, and reasoning
- capabilityLadder: CMM-style maturity levels (5 levels from Initial to Optimizing) with scores (0-100) and descriptions

INNOVATION ANALYSIS (MANDATORY):
- summary: 2-3 sentence overview of innovation landscape
- opportunities: 3-5 specific opportunities (actionable, concrete)
- risks: 3-5 specific risks (real concerns, not vague)
- recommendations: 3-5 specific recommendations (actionable steps)

CHARTS IN SECTIONS: Include ${adjustedChartCount} charts total distributed across sections.
Each section should have 1-3 relevant charts. Use chartType: "bar", "pie", "line", "radar", or "area".
Chart data MUST have "name" and "value" keys. Example: { "name": "Category", "value": 100 }
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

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
    
    // ========== VALIDATION: Check Chart Generation (Structured Format) ==========
    // Count charts in structured format: sections[].charts[]
    const countStructuredCharts = (content: any): number => {
      let count = 0;
      if (content?.sections && Array.isArray(content.sections)) {
        for (const section of content.sections) {
          if (section?.charts && Array.isArray(section.charts)) {
            count += section.charts.length;
          }
        }
      }
      // Also check V2 format as fallback
      count += countV2Charts(content);
      return count;
    };
    
    const chartCount = countStructuredCharts(contentJSON);
    const placeholderCount = countPlaceholders(contentJSON);
    
    console.log(`[${requestId}] 📊 Chart Validation:`);
    console.log(`[${requestId}]   - Charts generated: ${chartCount}`);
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
    
    console.log(`[${requestId}] 📝 Database flags: has_charts=${hasCharts}, has_placeholders=${hasPlaceholders}, chart_generation_failed=${chartGenerationFailed}`);
    
    // ========== PHASE 2: Generate Missing Charts if Needed (Structured Format) ==========
    let processedContent = contentJSON;
    
    if (chartCount < expectedChartCount * 0.5 && contentJSON?.sections) {
      console.log(`[${requestId}] 📊 Generating additional charts for sections...`);
      
      try {
        // Build a summary of the content for chart generation context
        const contentSummary = JSON.stringify(contentJSON).substring(0, 2000);
        
        // Count sections that need charts
        const sectionsNeedingCharts = contentJSON.sections.filter(
          (s: any) => !s.charts || s.charts.length === 0
        );
        
        if (sectionsNeedingCharts.length > 0) {
          const chartSystemPrompt = `You are a data visualisation specialist. Generate charts for a ${report_type} report about "${subject}".

OUTPUT FORMAT (MANDATORY):
{
  "section_charts": [
    {
      "section_title": "Exact section title to add chart to",
      "chart": {
        "chartType": "bar|pie|line|radar|area",
        "title": "Chart Title",
        "data": [
          { "name": "Category 1", "value": 100 },
          { "name": "Category 2", "value": 200 }
        ]
      }
    }
  ]
}

SECTIONS NEEDING CHARTS:
${sectionsNeedingCharts.map((s: any) => `- "${s.title}"`).join('\n')}

Generate 1-2 relevant charts per section. Use chartType: "bar", "pie", "line", "radar", or "area".`;

          const chartUserMessage = `Generate charts for this ${report_type} report about "${subject}".
Content: ${contentSummary}`;

          const charts = await generateChartsWithPerplexity(
            requestId,
            subject,
            contentSummary,
            chartSystemPrompt,
            chartUserMessage
          );
          
          console.log(`[${requestId}] ✅ Generated additional charts`);
          
          // Merge charts into sections
          if (charts && Array.isArray(charts)) {
            for (const chartData of charts) {
              if (chartData?.section_title && chartData?.chart) {
                const section = contentJSON.sections.find(
                  (s: any) => s.title === chartData.section_title
                );
                if (section) {
                  if (!section.charts) section.charts = [];
                  section.charts.push(chartData.chart);
                }
              }
            }
          }
        }
        
        processedContent = contentJSON;
      } catch (chartError: any) {
        console.error(`[${requestId}] ❌ Chart generation failed:`, chartError.message);
        console.warn(`[${requestId}] ⚠️ Continuing without additional charts`);
        processedContent = contentJSON;
      }
    } else {
      console.log(`[${requestId}] ✅ Content has ${chartCount} charts, no additional generation needed`);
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
