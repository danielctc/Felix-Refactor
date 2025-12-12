// @ts-nocheck
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Deep Research Report Edge Function
 * Uses Google's Gemini API for one-shot report generation
 * Saves directly to the report table for immediate availability
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { slug, prompt, subject, reportType, userId, quickGenerate } = await req.json();
    
    if (!slug || !prompt) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: slug and prompt' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    if (!GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`[deep-research] Starting one-shot generation for slug: ${slug}, quickGenerate: ${quickGenerate}`);

    // If this is a quick generate request, create a progress entry
    if (quickGenerate) {
      await supabase
        .from('report_progress')
        .upsert({
          slug,
          stage: 'researching',
          progress: 10,
          current_section: 'Gathering research data...',
          started_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, { onConflict: 'slug' });
    }

    // Build the research prompt for comprehensive report generation
    const researchPrompt = `
You are an expert technology research analyst creating a comprehensive report. Write in US English only.

**Topic:** ${subject || 'Technology Analysis'}
**Analysis Type:** ${reportType || 'analysis'}

**Research Request:**
${prompt}

**Instructions:**
Generate a detailed, well-structured research report. Do NOT include any meta information like date, author, or "prepared by" at the start. Start directly with a compelling title and then the content.

The report should include:

1. **Executive Summary** - A concise overview of key findings (2-3 paragraphs)

2. **Background & Context** - Set the stage with relevant history and current state

3. **Key Findings** - Present 4-6 major findings with:
   - Clear headings
   - Supporting data and statistics where available
   - Expert perspectives

4. **Analysis** - Deep dive into:
   - Strengths and opportunities
   - Challenges and risks
   - Market positioning
   - Competitive landscape

5. **Recommendations** - 3-5 actionable recommendations with:
   - Priority level (High/Medium/Low)
   - Implementation considerations
   - Expected outcomes

6. **Conclusion** - Summarize the key takeaways

**Formatting:**
- Start with a clear # Title (no date, no author, no metadata)
- Use markdown formatting with proper headers (## for sections, ### for subsections)
- Use US English spelling and grammar throughout (e.g., "analyze" not "analyse", "color" not "colour")
- Include bullet points for easy scanning
- Add relevant statistics and data points
- Keep paragraphs concise
- Use tables where comparing data makes sense
- Use bold for emphasis on key terms

Generate a comprehensive, professional-quality report that provides actionable insights.
`;

    // Update progress
    if (quickGenerate) {
      await supabase
        .from('report_progress')
        .update({
          stage: 'generating',
          progress: 30,
          current_section: 'Generating report content...',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
    }

    // Call Google's Gemini 3 API (using gemini-3-pro-preview for enhanced reasoning)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-preview:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: researchPrompt }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 16384,
            topP: 0.95,
            topK: 40
          },
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
          ]
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[deep-research] Gemini API error: ${response.status}`, errorText);
      
      // Update progress to failed
      if (quickGenerate) {
        await supabase
          .from('report_progress')
          .update({
            stage: 'failed',
            progress: 0,
            current_section: `Generation failed: ${response.status}`,
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
      }

      return new Response(
        JSON.stringify({ error: `Gemini API error: ${response.status}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log(`[deep-research] Received response from Gemini`);

    // Extract the generated content
    const generatedContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!generatedContent) {
      console.error('[deep-research] No content in Gemini response');
      
      if (quickGenerate) {
        await supabase
          .from('report_progress')
          .update({
            stage: 'failed',
            progress: 0,
            current_section: 'No content generated',
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);
      }

      return new Response(
        JSON.stringify({ error: 'No content generated' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update progress
    if (quickGenerate) {
      await supabase
        .from('report_progress')
        .update({
          stage: 'finalizing',
          progress: 80,
          current_section: 'Saving report...',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
    }

    // Extract title from the content or use subject
    const titleMatch = generatedContent.match(/^#\s+(.+)$/m);
    const reportTitle = titleMatch?.[1] || subject || `Report: ${slug}`;

    // Create the report content structure
    const reportContent = {
      markdown: generatedContent,
      raw: true,
      meta: {
        report_type: reportType || 'analysis',
        subject: subject,
        generated_at: new Date().toISOString(),
        generation_method: 'one-shot',
        model: 'gemini-3-pro-preview'
      },
      summary: generatedContent.slice(0, 500) + '...'
    };

    // Save directly to the report table for immediate availability
    if (quickGenerate && userId) {
      const { data: report, error: reportError } = await supabase
        .from('report')
        .insert({
          slug,
          title: reportTitle,
          content: reportContent,
          user_id: userId,
          status: 'published',
          report_type: reportType || 'analysis',
          generation_strategy: 'one-shot',
          has_charts: false,
          expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
        })
        .select()
        .single();

      if (reportError) {
        console.error('[deep-research] Report insert error:', reportError);
        
        await supabase
          .from('report_progress')
          .update({
            stage: 'failed',
            progress: 0,
            current_section: 'Failed to save report',
            updated_at: new Date().toISOString()
          })
          .eq('slug', slug);

        return new Response(
          JSON.stringify({ error: 'Failed to save report' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Update progress to complete
      await supabase
        .from('report_progress')
        .update({
          stage: 'complete',
          progress: 100,
          current_section: 'Report ready!',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);

      console.log(`[deep-research] Report saved successfully: ${report.id}`);

      return new Response(
        JSON.stringify({
          success: true,
          reportId: report.id,
          slug: report.slug,
          title: reportTitle,
          status: 'completed'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Legacy behavior: save to deep_research_jobs table
    const citationRegex = /https?:\/\/(?:www\.)?comparethecloud\.net[^\s\)\"\'<>]*/gi;
    const allCitations = generatedContent.match(citationRegex) || [];
    const uniqueCitations = [...new Set(allCitations)];

    const { data: job, error: insertError } = await supabase
      .from('deep_research_jobs')
      .insert({
        slug,
        status: 'completed',
        input_prompt: researchPrompt,
        result: {
          content: generatedContent,
          model: 'gemini-3-pro-preview',
          generatedAt: new Date().toISOString()
        },
        citations: uniqueCitations
      })
      .select()
      .single();

    if (insertError) {
      console.error('[deep-research] Database insert error:', insertError);
      return new Response(
        JSON.stringify({ error: 'Failed to save research results' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[deep-research] Job completed: ${job.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        jobId: job.id,
        status: 'completed',
        content: generatedContent,
        citations: uniqueCitations,
        citationCount: uniqueCitations.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[deep-research] Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
