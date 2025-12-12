// @ts-nocheck
// Chunked generation for ALL reports - breaks generation into smaller, reliable API calls
// This avoids JSON truncation and timeouts by splitting generation into sections

interface ChunkedGenerationOptions {
  requestId: string;
  slug: string;
  sections: Array<{ id: string; name: string; focus: string }>;
  fullPrompt: string;
  subject: string;
  customization: any;
  adminSupabase: any;
  report_type: string;
  enrichedContext: any[];
  detailPromptInstructions: string;
  chartRequirements: string;
  themePrompt: string;
  comparisonWeightsPrompt: string;
  sentimentOptionsPrompt: string;
  experimentPromptModification: string;
  sheetOverridePrompt: string;
  controlFrameTemplate: any;
  detailLevel?: string;
}

// Per-chunk token limits based on detail level
const CHUNK_TOKEN_LIMITS: Record<string, number> = {
  brief: 1500,
  balanced: 2000,
  comprehensive: 2500
};

// Timeout per chunk (60 seconds for Gemini to handle larger outputs, 45 seconds for OpenAI fallback)
const CHUNK_TIMEOUT_MS = 60000;
const OPENAI_CHUNK_TIMEOUT_MS = 45000;

// Model configuration - Gemini PRIMARY (Deep Research), OpenAI fallback
const PRIMARY_GEMINI_MODEL = "gemini-2.5-pro";
const FALLBACK_OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") || "gpt-5-mini-2025-08-07";
const LEGACY_OPENAI_MODEL = "gpt-4o-mini";

// Provider API keys
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");

// Helper to repair truncated JSON (when MAX_TOKENS cuts off output)
function repairTruncatedJSON(jsonString: string): any | null {
  try {
    // Count open brackets/braces
    let openBraces = 0;
    let openBrackets = 0;
    let inString = false;
    let escaped = false;
    
    for (let i = 0; i < jsonString.length; i++) {
      const char = jsonString[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      
      if (char === '{') openBraces++;
      if (char === '}') openBraces--;
      if (char === '[') openBrackets++;
      if (char === ']') openBrackets--;
    }
    
    // Remove incomplete trailing content (after last complete object/array)
    let repaired = jsonString.trimEnd();
    
    // Remove trailing incomplete strings or values
    repaired = repaired.replace(/,\s*"[^"]*$/, ''); // incomplete key
    repaired = repaired.replace(/,\s*$/, ''); // trailing comma
    repaired = repaired.replace(/:\s*"[^"]*$/, ': ""'); // incomplete string value
    repaired = repaired.replace(/:\s*$/, ': null'); // missing value
    
    // Close any open structures
    for (let i = 0; i < openBrackets; i++) {
      repaired += ']';
    }
    for (let i = 0; i < openBraces; i++) {
      repaired += '}';
    }
    
    return JSON.parse(repaired);
  } catch {
    return null;
  }
}

// Build model-aware request body
function buildOpenAIRequestBody(
  model: string,
  messages: any[],
  maxTokens: number
): Record<string, any> {
  const isGpt5OrNewer = model.includes('gpt-5') || model.includes('o3') || model.includes('o4');
  
  const body: Record<string, any> = {
    model,
    messages,
    response_format: { type: "json_object" }
  };
  
  if (isGpt5OrNewer) {
    // GPT-5 needs much higher budget due to reasoning tokens consuming the output
    body.max_completion_tokens = 25000;
  } else {
    // Legacy models use max_tokens and support temperature
    body.max_tokens = maxTokens;
    body.temperature = 0.7;
  }
  
  return body;
}

export async function generateReportInChunks(options: ChunkedGenerationOptions): Promise<any> {
  const {
    requestId,
    slug,
    sections,
    subject,
    customization,
    adminSupabase,
    detailPromptInstructions,
    chartRequirements,
    themePrompt,
    detailLevel = 'balanced'
  } = options;

  console.log(`[${requestId}] 🔄 Starting chunked generation with ${sections.length} sections (detail: ${detailLevel})`);
  console.log(`[${requestId}] 🤖 Model priority: Gemini (${PRIMARY_GEMINI_MODEL}) -> OpenAI (${FALLBACK_OPENAI_MODEL}) -> Perplexity`);

  if (!GEMINI_API_KEY && !OPENAI_API_KEY) {
    throw new Error("Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured");
  }

  // Get token limit for this detail level
  const chunkTokenLimit = CHUNK_TOKEN_LIMITS[detailLevel] || CHUNK_TOKEN_LIMITS.balanced;
  console.log(`[${requestId}] 📊 Using ${chunkTokenLimit} tokens per chunk for ${detailLevel} detail level`);

  // Track accumulated response
  const sectionResponses: any[] = [];
  let mergedData: any = {
    hero: {},
    sections: [],
    charts: [],
    meta: {
      generatedAt: new Date().toISOString(),
      subject,
      chunkedGeneration: true,
      totalSections: sections.length,
      detailLevel
    }
  };

  // Generate each section with retry and fallback logic
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const sectionNumber = i + 1;
    const progressPercent = Math.round((sectionNumber / sections.length) * 100);

    console.log(`[${requestId}] 📝 Generating section ${sectionNumber}/${sections.length}: ${section.name}`);

    // Update progress
    await adminSupabase
      .from('report_progress')
      .upsert({
        slug,
        stage: 'generation',
        progress: progressPercent,
        current_section: section.name,
        sections_complete: i,
        sections_total: sections.length,
        estimated_time_remaining: (sections.length - i) * 30,
        updated_at: new Date().toISOString()
      });

    // Build section-specific prompt
    const sectionPrompt = buildSectionPrompt(section, subject, sectionNumber, sections.length, customization);
    
    let sectionData: any = null;
    
    // ========== PRIMARY: Try Gemini first ==========
    if (GEMINI_API_KEY) {
      try {
        console.log(`[${requestId}] 🚀 [PRIMARY] Trying Gemini (${PRIMARY_GEMINI_MODEL}) for section ${sectionNumber}...`);
        
        sectionData = await generateSectionWithGemini(
          requestId,
          sectionNumber,
          section,
          sectionPrompt,
          detailPromptInstructions,
          themePrompt,
          chunkTokenLimit
        );
        
        if (sectionData) {
          const sectionJSON = JSON.stringify(sectionData);
          const estimatedTokens = sectionJSON.length / 4;
          console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with Gemini (${estimatedTokens} tokens)`);
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        }
      } catch (geminiError) {
        const errorMessage = geminiError instanceof Error ? geminiError.message : String(geminiError);
        console.warn(`[${requestId}] ⚠️ [PRIMARY] Gemini failed for section ${sectionNumber}: ${errorMessage}`);
      }
    }
    
    // ========== FALLBACK 1: Try OpenAI if Gemini failed ==========
    if (!sectionData && OPENAI_API_KEY) {
      try {
        console.log(`[${requestId}] 🔄 [FALLBACK 1] Trying OpenAI (${FALLBACK_OPENAI_MODEL}) for section ${sectionNumber}...`);
        
        sectionData = await generateSingleSectionWithTimeout(
          requestId,
          sectionNumber,
          section,
          sectionPrompt,
          detailPromptInstructions,
          themePrompt,
          "https://api.openai.com/v1/chat/completions",
          OPENAI_API_KEY,
          FALLBACK_OPENAI_MODEL,
          0,
          chunkTokenLimit
        );
        
        if (sectionData) {
          const sectionJSON = JSON.stringify(sectionData);
          const estimatedTokens = sectionJSON.length / 4;
          console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with OpenAI (${estimatedTokens} tokens)`);
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        }
      } catch (openaiError) {
        const errorMessage = openaiError instanceof Error ? openaiError.message : String(openaiError);
        console.warn(`[${requestId}] ⚠️ [FALLBACK 1] OpenAI failed for section ${sectionNumber}: ${errorMessage}`);
        
        // Try legacy OpenAI model
        try {
          console.log(`[${requestId}] 🔄 [FALLBACK 1b] Trying legacy OpenAI (${LEGACY_OPENAI_MODEL}) for section ${sectionNumber}...`);
          
          sectionData = await generateSingleSectionWithTimeout(
            requestId,
            sectionNumber,
            section,
            sectionPrompt,
            detailPromptInstructions,
            themePrompt,
            "https://api.openai.com/v1/chat/completions",
            OPENAI_API_KEY,
            LEGACY_OPENAI_MODEL,
            0,
            chunkTokenLimit
          );
          
          if (sectionData) {
            console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with legacy OpenAI`);
            await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
          }
        } catch (legacyError) {
          const legacyErrorMessage = legacyError instanceof Error ? legacyError.message : String(legacyError);
          console.warn(`[${requestId}] ⚠️ [FALLBACK 1b] Legacy OpenAI failed for section ${sectionNumber}: ${legacyErrorMessage}`);
        }
      }
    }
    
    
    // ========== FALLBACK 2: Try Perplexity as last resort ==========
    if (!sectionData && PERPLEXITY_API_KEY) {
      try {
        console.log(`[${requestId}] 🔄 [FALLBACK 2] Trying Perplexity for section ${sectionNumber}...`);
        sectionData = await generateSectionWithPerplexity(
          requestId,
          sectionNumber,
          section,
          sectionPrompt,
          detailPromptInstructions,
          themePrompt,
          chunkTokenLimit
        );
        
        if (sectionData) {
          console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with Perplexity`);
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        }
      } catch (perplexityError) {
        const perplexityErrorMessage = perplexityError instanceof Error ? perplexityError.message : String(perplexityError);
        console.warn(`[${requestId}] ⚠️ [FALLBACK 2] Perplexity failed for section ${sectionNumber}: ${perplexityErrorMessage}`);
      }
    }
    
    // Generate placeholder if all providers failed
    if (!sectionData) {
      console.error(`[${requestId}] ❌ All providers failed for section ${sectionNumber}, generating placeholder`);
      sectionData = generatePlaceholderSection(section, sectionNumber, sections.length);
      await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
    }

    // Merge section into accumulated data
    if (sectionNumber === 1 && sectionData?.hero) {
      mergedData.hero = sectionData.hero;
    }
    if (sectionData?.sections) {
      mergedData.sections.push(...sectionData.sections);
    }
    if (sectionData?.charts) {
      mergedData.charts.push(...sectionData.charts);
    }

    sectionResponses.push(sectionData);
  }

  console.log(`[${requestId}] ✅ Chunked generation complete: ${mergedData.sections.length} sections, ${mergedData.charts.length} charts`);
  return mergedData;
}

// Generate a single section with timeout
async function generateSingleSectionWithTimeout(
  requestId: string,
  sectionNumber: number,
  section: any,
  sectionPrompt: string,
  detailPromptInstructions: string,
  themePrompt: string,
  endpoint: string,
  apiKey: string,
  model: string,
  retryCount: number,
  chunkTokenLimit: number
): Promise<any> {
  // Reduce token limit on retries to avoid truncation
  const maxTokens = retryCount === 0 ? chunkTokenLimit : Math.floor(chunkTokenLimit * 0.75);
  
  const messages = [
    {
      role: "system",
      content: `You are an expert analyst generating a detailed section of a comprehensive report using UK English spelling.
      
${detailPromptInstructions}

${themePrompt}

SECTION FOCUS: ${section.name}
${section.focus}

${sectionNumber === 1 ? `IMPORTANT: As this is the first section, include a 'hero' object with title, subtitle, and summary.` : ''}

CRITICAL OUTPUT LIMITS (to prevent truncation):
- Maximum ${Math.floor(maxTokens * 0.6)} words per section
- Maximum 3 charts per section
- Stay within ${maxTokens} tokens total

CRITICAL: Return ONLY valid JSON. No markdown code blocks, no explanations.
JSON structure: { "sections": [...], "charts": [...] ${sectionNumber === 1 ? ', "hero": { "title": "...", "subtitle": "...", "summary": "..." }' : ''} }`
    },
    {
      role: "user",
      content: sectionPrompt
    }
  ];

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CHUNK_TIMEOUT_MS);

  try {
    // Build model-aware request body
    const requestBody = buildOpenAIRequestBody(model, messages, maxTokens);
    
    console.log(`[${requestId}] 📤 Section ${sectionNumber} API call:`, {
      model,
      isGpt5: model.includes('gpt-5'),
      tokenParam: model.includes('gpt-5') ? 'max_completion_tokens: 25000' : `max_tokens: ${maxTokens}`,
    });
    
    const apiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error(`[${requestId}] ❌ Section ${sectionNumber} API error:`, apiResponse.status, errorText);
      throw new Error(`API error: ${apiResponse.status} - ${errorText.substring(0, 200)}`);
    }

    const apiResult = await apiResponse.json() as { 
      choices?: Array<{ message?: { content?: string }, finish_reason?: string }>,
      model?: string,
      usage?: { prompt_tokens?: number, completion_tokens?: number, total_tokens?: number },
      error?: any
    };
    
    // Detailed debug logging
    const content = apiResult.choices?.[0]?.message?.content;
    console.log(`[${requestId}] 📦 Section ${sectionNumber} OpenAI response:`, {
      model: apiResult.model,
      finish_reason: apiResult.choices?.[0]?.finish_reason,
      hasContent: !!content,
      contentLength: content?.length || 0,
      usage: apiResult.usage,
      error: apiResult.error
    });

    if (!content) {
      console.error(`[${requestId}] ❌ Section ${sectionNumber} - No content returned. Full response:`, JSON.stringify(apiResult).substring(0, 500));
      throw new Error(`No content returned (finish_reason: ${apiResult.choices?.[0]?.finish_reason || 'unknown'})`);
    }

    let sectionData;
    try {
      sectionData = JSON.parse(content);
    } catch (parseError) {
      console.error(`[${requestId}] ❌ Failed to parse section ${sectionNumber} JSON:`, content.substring(0, 500));
      throw new Error(`JSON parse error`);
    }

    return sectionData;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Section ${sectionNumber} timed out after ${CHUNK_TIMEOUT_MS}ms`);
    }
    throw error;
  }
}

// Gemini fallback generator - Updated to gemini-2.5-flash
async function generateSectionWithGemini(
  requestId: string,
  sectionNumber: number,
  section: any,
  sectionPrompt: string,
  detailPromptInstructions: string,
  themePrompt: string,
  chunkTokenLimit: number
): Promise<any> {
  // Updated to gemini-2.5-flash
  const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CHUNK_TIMEOUT_MS);
  
  try {
    const response = await fetch(geminiEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `${detailPromptInstructions}\n\n${themePrompt}\n\nSECTION: ${section.name}\n${section.focus}\n\n${sectionPrompt}\n\nReturn ONLY valid JSON: { "sections": [...], "charts": [...] }`
          }]
        }],
        generationConfig: {
          maxOutputTokens: 65536, // Gemini 2.5 Flash supports up to 65K output tokens
          temperature: 0.7
        }
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorText.substring(0, 200)}`);
    }
    
    const result = await response.json();
    const content = result.candidates?.[0]?.content?.parts?.[0]?.text;
    const finishReason = result.candidates?.[0]?.finishReason;
    
    // Debug logging for Gemini
    console.log(`[${requestId}] 📦 Section ${sectionNumber} Gemini response:`, {
      hasContent: !!content,
      contentLength: content?.length || 0,
      finishReason
    });
    
    if (!content) {
      throw new Error("No content from Gemini");
    }
    
    // Handle MAX_TOKENS truncation - attempt to repair truncated JSON
    if (finishReason === 'MAX_TOKENS') {
      console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} Gemini hit MAX_TOKENS, attempting JSON repair...`);
    }
    
    // Improved JSON extraction - handle markdown code blocks
    let cleanedContent = content;
    
    // Remove markdown code blocks if present
    if (cleanedContent.includes('```json')) {
      cleanedContent = cleanedContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (cleanedContent.includes('```')) {
      cleanedContent = cleanedContent.replace(/```\n?/g, '');
    }
    
    // Try regex extraction as fallback
    const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanedContent = jsonMatch[0];
    }
    
    // Try standard parse first
    try {
      return JSON.parse(cleanedContent.trim());
    } catch (parseError) {
      // If MAX_TOKENS was hit, try to repair the truncated JSON
      if (finishReason === 'MAX_TOKENS') {
        console.log(`[${requestId}] 🔧 Section ${sectionNumber} attempting truncated JSON repair...`);
        const repaired = repairTruncatedJSON(cleanedContent.trim());
        if (repaired) {
          console.log(`[${requestId}] ✅ Section ${sectionNumber} JSON repair successful`);
          return repaired;
        }
      }
      throw parseError;
    }
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

// Perplexity fallback generator
async function generateSectionWithPerplexity(
  requestId: string,
  sectionNumber: number,
  section: any,
  sectionPrompt: string,
  detailPromptInstructions: string,
  themePrompt: string,
  chunkTokenLimit: number
): Promise<any> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CHUNK_TIMEOUT_MS);
  
  try {
    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "sonar-pro",
        messages: [
          {
            role: "system",
            content: `${detailPromptInstructions}\n\n${themePrompt}\n\nReturn ONLY valid JSON.`
          },
          {
            role: "user",
            content: `${sectionPrompt}\n\nReturn JSON: { "sections": [...], "charts": [...] }`
          }
        ],
        max_tokens: chunkTokenLimit
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Perplexity API error: ${response.status} - ${errorText.substring(0, 200)}`);
    }
    
    const result = await response.json();
    const content = result.choices?.[0]?.message?.content;
    
    // Debug logging for Perplexity
    console.log(`[${requestId}] 📦 Section ${sectionNumber} Perplexity response:`, {
      hasContent: !!content,
      contentLength: content?.length || 0,
      finishReason: result.choices?.[0]?.finish_reason
    });
    
    if (!content) {
      throw new Error("No content from Perplexity");
    }
    
    // Clean and parse JSON
    let cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try regex extraction
    const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanedContent = jsonMatch[0];
    }
    
    return JSON.parse(cleanedContent);
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

// Generate a placeholder section when all providers fail
function generatePlaceholderSection(section: any, sectionNumber: number, totalSections: number): any {
  const result: any = {
    sections: [{
      title: section.name,
      content: `This section covering ${section.name} is being generated. Please refresh to see the complete content.`,
      type: "text"
    }],
    charts: []
  };
  
  if (sectionNumber === 1) {
    result.hero = {
      title: "Report",
      subtitle: "Analysis in progress",
      summary: "Content is being generated. Some sections may require a refresh to display completely."
    };
  }
  
  return result;
}

// Save section to database for progressive display
async function saveSectionToDatabase(
  adminSupabase: any,
  slug: string,
  sectionNumber: number,
  sectionData: any,
  mergedData: any
) {
  try {
    // Merge this section into accumulated data
    if (sectionNumber === 1 && sectionData.hero) {
      mergedData.hero = sectionData.hero;
    }
    if (sectionData.sections) {
      // Avoid duplicates by checking if section already exists
      const newSections = sectionData.sections.filter((newSec: any) => 
        !mergedData.sections.some((existingSec: any) => existingSec.title === newSec.title)
      );
      mergedData.sections.push(...newSections);
    }
    if (sectionData.charts) {
      mergedData.charts.push(...sectionData.charts);
    }

    // Save partial report to database
    const { error: updateError } = await adminSupabase
      .from('report')
      .update({
        content: mergedData,
        status: 'processing',
        updated_at: new Date().toISOString()
      })
      .eq('slug', slug);

    if (updateError) {
      console.error(`Failed to save section ${sectionNumber}:`, updateError);
    } else {
      console.log(`✅ Section ${sectionNumber} saved to database (progressive display)`);
    }
  } catch (error) {
    console.error(`Error saving section ${sectionNumber}:`, error);
  }
}

function buildSectionPrompt(
  section: { id: string; name: string; focus: string },
  subject: string,
  sectionNumber: number,
  totalSections: number,
  customization: any
): string {
  return `Generate section ${sectionNumber} of ${totalSections} for a comprehensive analysis report.

SUBJECT: ${subject}

SECTION: ${section.name}
FOCUS AREAS: ${section.focus}

REQUIREMENTS:
- Provide in-depth analysis specific to this section
- Include 2-3 relevant charts with real data
- Use professional tone and authoritative language
- Include specific examples and concrete details
- Add actionable insights

${customization?.maxDetailLevel?.contextDepth === 'maximum' ? 'MAXIMUM DETAIL: Provide extensive analysis with technical depth.' : ''}

${sectionNumber === 1 ? `
As the first section, include:
- A compelling hero section (title, subtitle, summary)
- Executive overview
- Key takeaways
` : ''}

${sectionNumber === totalSections ? `
As the final section, include:
- Strategic recommendations
- Next steps
- Implementation guidance
` : ''}

Return ONLY valid JSON following the specified format. No explanations or markdown.`;
}
