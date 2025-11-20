// @ts-nocheck
// Chunked generation for Maximum Detail reports
// This avoids JSON truncation by splitting generation into sections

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
    themePrompt
  } = options;

  console.log(`[${requestId}] 🔄 Starting chunked generation with ${sections.length} sections`);

  const THESYS_API_KEY = Deno.env.get("THESYS_API_KEY");
  if (!THESYS_API_KEY) {
    throw new Error("THESYS_API_KEY is not configured");
  }

  const modelToUse = "c1/openai/gpt-5/v-20250930";
  const endpoint = "https://api.thesys.dev/v1/embed/chat/completions";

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
      totalSections: sections.length
    }
  };

  // Generate each section with retry logic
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
        estimated_time_remaining: (sections.length - i) * 90, // 1.5 minutes per section
        updated_at: new Date().toISOString()
      });

    // Build section-specific prompt
    const sectionPrompt = buildSectionPrompt(section, subject, sectionNumber, sections.length, customization);
    
    let sectionData: any = null;
    let retryCount = 0;
    const maxRetries = 2;
    
    // Retry loop for failed sections
    while (!sectionData && retryCount <= maxRetries) {
      try {
        if (retryCount > 0) {
          console.log(`[${requestId}] 🔄 Retry ${retryCount}/${maxRetries} for section ${sectionNumber}`);
        }
        
        sectionData = await generateSingleSection(
          requestId,
          sectionNumber,
          section,
          sectionPrompt,
          detailPromptInstructions,
          themePrompt,
          endpoint,
          THESYS_API_KEY,
          modelToUse,
          retryCount
        );
        
        // Validate and save section immediately
        if (sectionData) {
          const sectionJSON = JSON.stringify(sectionData);
          const estimatedTokens = sectionJSON.length / 4;
          console.log(`[${requestId}] ✅ Section ${sectionNumber} generated (${estimatedTokens} tokens)`);
          
          // Save this section to database immediately (progressive display)
          await saveSectionToDatabase(adminSupabase, slug, sectionNumber, sectionData, mergedData);
        }
      } catch (error) {
        retryCount++;
        if (retryCount > maxRetries) {
          console.error(`[${requestId}] ❌ Section ${sectionNumber} failed after ${maxRetries} retries:`, error);
          throw new Error(`Failed to generate section ${sectionNumber}: ${section.name}`);
        }
        console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} attempt ${retryCount} failed, retrying...`);
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
      }
    }

    // Merge section into accumulated data
    if (sectionNumber === 1 && sectionData.hero) {
      mergedData.hero = sectionData.hero;
    }
    if (sectionData.sections) {
      mergedData.sections.push(...sectionData.sections);
    }
    if (sectionData.charts) {
      mergedData.charts.push(...sectionData.charts);
    }

    sectionResponses.push(sectionData);
  }

  return mergedData;
}

// Generate a single section with retry-aware sizing
async function generateSingleSection(
  requestId: string,
  sectionNumber: number,
  section: any,
  sectionPrompt: string,
  detailPromptInstructions: string,
  themePrompt: string,
  endpoint: string,
  apiKey: string,
  model: string,
  retryCount: number
): Promise<any> {
  // Reduce token limit on retries to avoid truncation
  const maxTokens = retryCount === 0 ? 2000 : retryCount === 1 ? 1500 : 1000;
  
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
- Maximum ${maxTokens * 0.75} words per section
- Maximum 4 charts per section
- Stay within ${maxTokens} tokens total

CRITICAL: Return ONLY valid JSON. No markdown code blocks, no explanations.`
    },
    {
      role: "user",
      content: sectionPrompt
    }
  ];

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
      max_tokens: maxTokens,
      temperature: 0.7
    })
  });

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
    
    const sectionJSON = JSON.stringify(sectionData);
    const estimatedTokens = sectionJSON.length / 4;

    if (estimatedTokens > 2500) {
      console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} is large (${estimatedTokens} tokens)`);
    }
  } catch (parseError) {
    console.error(`[${requestId}] ❌ Failed to parse section ${sectionNumber} JSON:`, content.substring(0, 500));
    throw new Error(`JSON parse error`);
  }

  return sectionData;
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
      mergedData.sections.push(...sectionData.sections);
    }
    if (sectionData.charts) {
      mergedData.charts.push(...sectionData.charts);
    }

    // Save partial report to database
    const { error: updateError } = await adminSupabase
      .from('report')
      .update({
        c1_response: mergedData,
        processing_status: 'processing',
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
