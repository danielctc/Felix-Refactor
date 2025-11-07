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

  const modelToUse = "c1/anthropic/claude-sonnet-4/v-20250930";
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

  // Generate each section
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
        estimated_time_remaining: (sections.length - i) * 120, // 2 minutes per section
        updated_at: new Date().toISOString()
      });

    // Build section-specific prompt
    const sectionPrompt = buildSectionPrompt(section, subject, sectionNumber, sections.length, customization);

    const messages = [
      {
        role: "system",
        content: `You are an expert analyst generating a detailed section of a comprehensive report.
        
${detailPromptInstructions}

${themePrompt}

SECTION FOCUS: ${section.name}
${section.focus}

${sectionNumber === 1 ? `IMPORTANT: As this is the first section, include a 'hero' object with title, subtitle, and summary.` : ''}

CRITICAL: Return ONLY valid JSON. No markdown code blocks, no explanations.
Format:
{
  ${sectionNumber === 1 ? '"hero": { "title": "...", "subtitle": "...", "summary": "..." },' : ''}
  "sections": [{
    "id": "${section.id}",
    "title": "${section.name}",
    "content": "...",
    "insights": ["...", "..."]
  }],
  "charts": [...],
  "meta": {
    "sectionId": "${section.id}",
    "sectionNumber": ${sectionNumber},
    "generatedAt": "${new Date().toISOString()}"
  }
}

CRITICAL OUTPUT LIMITS:
- Keep section content under 3000 words
- Limit to 3 charts maximum per section
- If approaching token limit, prioritize quality over quantity
- Use concise, information-dense language

${chartRequirements}`
      },
      {
        role: "user",
        content: sectionPrompt
      }
    ];

    // Make API call for this section
    let sectionData: any;
    let attempts = 0;
    const maxAttempts = 2;

    while (attempts < maxAttempts) {
      attempts++;
      try {
        console.log(`[${requestId}] 🚀 Calling Thesys for section ${sectionNumber} (attempt ${attempts})`);
        
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${THESYS_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: modelToUse,
            messages,
            response_format: { type: "json_object" },
            max_tokens: 2000 // Hard limit: ~1500 words max per section
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API error ${response.status}: ${errorText}`);
        }

        const apiResponse = await response.json();
        let content = apiResponse.choices?.[0]?.message?.content;

        if (!content) {
          throw new Error("No content in API response");
        }

        // Clean content
        content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
        content = content
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>');

        sectionData = JSON.parse(content);
        
        // Validate section size
        const sectionJSON = JSON.stringify(sectionData);
        const estimatedTokens = Math.ceil(sectionJSON.length / 4);
        
        if (estimatedTokens > 2500) {
          console.warn(`[${requestId}] ⚠️ Section ${sectionNumber} is large (${estimatedTokens} tokens) - may cause issues`);
        }
        
        console.log(`[${requestId}] ✅ Section ${sectionNumber} generated (${estimatedTokens} tokens)`);
        break;

      } catch (error) {
        console.error(`[${requestId}] ❌ Section ${sectionNumber} attempt ${attempts} failed:`, error);
        
        // Detect truncation errors
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isTruncation = errorMessage.includes('Unterminated string') || 
                             errorMessage.includes('Unexpected end of JSON') ||
                             errorMessage.includes('Expected');
        
        if (isTruncation) {
          console.error(`[${requestId}] 🚨 TRUNCATION DETECTED in section ${sectionNumber}`);
          await adminSupabase.from('report_progress').update({
            stage: 'generation',
            current_section: `⚠️ Section ${sectionNumber} truncated - retrying with reduced scope`
          }).eq('slug', slug);
        }
        
        if (attempts >= maxAttempts) {
          // On final failure, create a minimal section
          sectionData = {
            sections: [{
              id: section.id,
              title: section.name,
              content: `Failed to generate ${section.name} after ${maxAttempts} attempts. Error: ${error instanceof Error ? error.message : String(error)}`,
              insights: ["Generation failed - please try again"]
            }],
            charts: [],
            meta: {
              sectionId: section.id,
              error: true,
              errorMessage: error instanceof Error ? error.message : String(error)
            }
          };
        } else {
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }

    sectionResponses.push(sectionData);

    // Merge section into accumulated data
    if (sectionNumber === 1 && sectionData.hero) {
      mergedData.hero = sectionData.hero;
    }

    if (sectionData.sections && Array.isArray(sectionData.sections)) {
      mergedData.sections.push(...sectionData.sections);
    }

    if (sectionData.charts && Array.isArray(sectionData.charts)) {
      mergedData.charts.push(...sectionData.charts);
    }

    // Update charts count
    await adminSupabase
      .from('report_progress')
      .update({
        charts_generated: mergedData.charts.length,
        sections_complete: sectionNumber
      })
      .eq('slug', slug);
  }

  console.log(`[${requestId}] ✅ All ${sections.length} sections generated`);
  console.log(`[${requestId}] 📊 Total sections: ${mergedData.sections.length}, Total charts: ${mergedData.charts.length}`);

  // Final progress update
  await adminSupabase
    .from('report_progress')
    .upsert({
      slug,
      stage: 'validation',
      progress: 95,
      current_section: 'Finalizing report',
      sections_complete: sections.length,
      sections_total: sections.length,
      charts_generated: mergedData.charts.length,
      estimated_time_remaining: 10,
      updated_at: new Date().toISOString()
    });

  return mergedData;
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
