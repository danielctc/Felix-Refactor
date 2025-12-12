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

// Timeout per chunk (30 seconds)
const CHUNK_TIMEOUT_MS = 30000;

// Fallback providers
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");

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

  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const modelToUse = "gpt-5-2025-08-07";
  const endpoint = "https://api.openai.com/v1/chat/completions";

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
        estimated_time_remaining: (sections.length - i) * 30, // 30 seconds per section
        updated_at: new Date().toISOString()
      });

    // Build section-specific prompt
    const sectionPrompt = buildSectionPrompt(section, subject, sectionNumber, sections.length, customization);
    
    let sectionData: any = null;
    let retryCount = 0;
    const maxRetries = 2;
    
    // Retry loop with fallback providers
    while (!sectionData && retryCount <= maxRetries) {
      try {
        if (retryCount > 0) {
          console.log(`[${requestId}] 🔄 Retry ${retryCount}/${maxRetries} for section ${sectionNumber}`);
        }
        
        // Try OpenAI first
        sectionData = await generateSingleSectionWithTimeout(
          requestId,
          sectionNumber,
          section,
          sectionPrompt,
          detailPromptInstructions,
          themePrompt,
          endpoint,
          OPENAI_API_KEY,  // Fixed: was THESYS_API_KEY
          modelToUse,
          retryCount,
          chunkTokenLimit
        );
        
        // Validate and save section immediately
        if (sectionData) {
          const sectionJSON = JSON.stringify(sectionData);
          const estimatedTokens = sectionJSON.length / 4;
          console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with OpenAI (${estimatedTokens} tokens)`);
          
          // Save this section to database immediately (progressive display)
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isTimeout = errorMessage.includes('timeout') || errorMessage.includes('aborted');
        
        console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} OpenAI ${isTimeout ? 'timed out' : 'failed'}: ${errorMessage}`);
        
        // Try Gemini fallback
        if (GEMINI_API_KEY) {
          try {
            console.log(`[${requestId}] 🔄 Trying Gemini fallback for section ${sectionNumber}...`);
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
              console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with Gemini fallback`);
              await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
              break; // Success with fallback
            }
          } catch (geminiError) {
            console.warn(`[${requestId}] ⚠️ Gemini fallback failed for section ${sectionNumber}:`, geminiError);
          }
        }
        
        // Try Perplexity fallback
        if (!sectionData && PERPLEXITY_API_KEY) {
          try {
            console.log(`[${requestId}] 🔄 Trying Perplexity fallback for section ${sectionNumber}...`);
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
              console.log(`[${requestId}] ✅ Section ${sectionNumber} generated with Perplexity fallback`);
              await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
              break; // Success with fallback
            }
          } catch (perplexityError) {
            console.warn(`[${requestId}] ⚠️ Perplexity fallback failed for section ${sectionNumber}:`, perplexityError);
          }
        }
        
        retryCount++;
        if (retryCount > maxRetries) {
          console.error(`[${requestId}] ❌ Section ${sectionNumber} failed after ${maxRetries} retries and all fallbacks`);
          // Generate a minimal placeholder section instead of failing entirely
          sectionData = generatePlaceholderSection(section, sectionNumber, sections.length);
          console.log(`[${requestId}] 📝 Generated placeholder for section ${sectionNumber}`);
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        } else {
          console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} attempt ${retryCount} failed, retrying...`);
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
        }
      }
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
    const apiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages,
        response_format: { type: "json_object" },
        max_completion_tokens: maxTokens
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error(`[${requestId}] ❌ Section ${sectionNumber} API error:`, apiResponse.status, errorText);
      throw new Error(`API error: ${apiResponse.status}`);
    }

    const apiResult = await apiResponse.json() as { 
      choices?: Array<{ message?: { content?: string } }> 
    };
    const content = apiResult.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error(`No content returned`);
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

// Gemini fallback generator
async function generateSectionWithGemini(
  requestId: string,
  sectionNumber: number,
  section: any,
  sectionPrompt: string,
  detailPromptInstructions: string,
  themePrompt: string,
  chunkTokenLimit: number
): Promise<any> {
  const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
  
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
          maxOutputTokens: chunkTokenLimit,
          temperature: 0.7
        }
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }
    
    const result = await response.json();
    const content = result.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!content) {
      throw new Error("No content from Gemini");
    }
    
    // Clean and parse JSON
    let cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleanedContent);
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
      throw new Error(`Perplexity API error: ${response.status}`);
    }
    
    const result = await response.json();
    const content = result.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No content from Perplexity");
    }
    
    // Clean and parse JSON
    let cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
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
