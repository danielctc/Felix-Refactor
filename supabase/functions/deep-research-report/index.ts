// @ts-nocheck
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Deep Research Report Edge Function
 * Uses Google's Gemini API for structured report generation with charts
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

    console.log(`[deep-research] Starting structured generation for slug: ${slug}, quickGenerate: ${quickGenerate}`);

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

    // Build the structured research prompt
    const researchPrompt = `
You are an expert technology research analyst. Generate a comprehensive research report in VALID JSON format.

**CRITICAL: Use UK English spelling throughout (e.g., "colour" not "color", "analyse" not "analyze", "organisation" not "organization", "recognise" not "recognize", "centre" not "center", "behaviour" not "behavior", "favour" not "favor", "prioritise" not "prioritize").**

**Topic:** ${subject || 'Technology Analysis'}
**Analysis Type:** ${reportType || 'analysis'}

**Research Request:**
${prompt}

**CRITICAL: Output ONLY valid JSON. No markdown, no code blocks, no explanations. Do NOT include any date, author, prepared by metadata in the content.**

Generate a JSON object with this exact structure:
{
  "reportTitle": "Clear, compelling title for the report",
  "executive_summary": "2-3 paragraph executive summary with key findings and recommendations",
  "sections": [
    {
      "title": "Section Title",
      "content": "Detailed markdown content for this section. Use **bold** for emphasis, bullet points, and clear paragraphs.",
      "charts": [
        {
          "chartType": "bar|pie|line|radar",
          "title": "Chart title",
          "data": [
            { "name": "Category 1", "value": 85 },
            { "name": "Category 2", "value": 72 }
          ]
        }
      ]
    }
  ],
  "analyst_quotes": [
    {
      "analyst_name": "Analyst Name",
      "firm": "Gartner|Forrester|IDC|McKinsey|Deloitte|etc",
      "quote": "Notable analyst quote or insight about the topic",
      "rating": "Positive|Neutral|Cautious|Critical",
      "date": "2024-01-15"
    }
  ],
  "sentiment_analysis": {
    "overall_score": 75,
    "summary": "Overall sentiment analysis summary",
    "breakdown": [
      { "name": "Industry Analysts", "value": 82 },
      { "name": "Developer Community", "value": 78 },
      { "name": "Enterprise Users", "value": 71 },
      { "name": "Social Media", "value": 65 }
    ],
    "trends": [
      { "name": "Jan", "value": 65 },
      { "name": "Feb", "value": 68 },
      { "name": "Mar", "value": 72 },
      { "name": "Apr", "value": 75 },
      { "name": "May", "value": 78 },
      { "name": "Jun", "value": 75 }
    ],
    "key_themes": ["Theme 1", "Theme 2", "Theme 3"]
  },
  "innovation_analysis": {
    "summary": "Innovation landscape summary",
    "opportunities": ["Opportunity 1", "Opportunity 2", "Opportunity 3"],
    "risks": ["Risk 1", "Risk 2", "Risk 3"],
    "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
  },
  "meta": {
    "generatedAt": "${new Date().toISOString()}",
    "subject": "${subject || 'Technology Analysis'}",
    "model": "gemini-3-pro-preview"
  }
}

**REQUIRED SECTIONS (create all of these):**
1. "Executive Summary" - Overview with key metrics chart (bar chart with 4-6 key metrics)
2. "Market Overview" - Current state with market share pie chart
3. "Technical Analysis" - Deep dive with comparison radar chart
4. "Competitive Landscape" - Competitor comparison with bar chart
5. "Sentiment Analysis" - Include social sentiment data with line chart showing trends
6. "Strengths & Weaknesses" - SWOT-style analysis
7. "Recommendations" - Actionable recommendations with priority bar chart
8. "Conclusion" - Final summary

**ANALYST QUOTES REQUIREMENTS:**
- Include 3-5 notable quotes from recognised industry analysts
- Use real analyst firms like Gartner, Forrester, IDC, McKinsey, Deloitte
- Quotes should be insightful and relevant to the topic
- Include realistic ratings and recent dates

**CHART DATA REQUIREMENTS:**
- Each chart must have "chartType", "title", and "data" array
- Data array items must have "name" (string) and "value" (number 0-100)
- Use realistic, plausible data based on your knowledge
- Include 4-8 data points per chart

**SENTIMENT REQUIREMENTS:**
- Include realistic sentiment scores (0-100)
- Provide trend data for the past 6 months
- Include key themes being discussed

Generate complete, realistic data. Output ONLY the JSON object.`;

    // Update progress
    if (quickGenerate) {
      await supabase
        .from('report_progress')
        .update({
          stage: 'generating',
          progress: 30,
          current_section: 'Generating structured report with charts...',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
    }

    // Call Google's Gemini 3 API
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
            maxOutputTokens: 32768,
            topP: 0.95,
            topK: 40,
            responseMimeType: "application/json"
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
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!generatedText) {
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

    // Parse the JSON response
    let reportData;
    try {
      // Clean up potential markdown code blocks
      let cleanJson = generatedText.trim();
      if (cleanJson.startsWith('```json')) {
        cleanJson = cleanJson.slice(7);
      }
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.slice(3);
      }
      if (cleanJson.endsWith('```')) {
        cleanJson = cleanJson.slice(0, -3);
      }
      reportData = JSON.parse(cleanJson.trim());
    } catch (parseError) {
      console.error('[deep-research] Failed to parse JSON:', parseError);
      console.log('[deep-research] Raw response:', generatedText.slice(0, 500));
      
      // Fallback: create structured data from raw text
      reportData = {
        reportTitle: subject || `Report: ${slug}`,
        executive_summary: generatedText.slice(0, 1000),
        sections: [
          {
            title: "Analysis",
            content: generatedText,
            charts: []
          }
        ],
        meta: {
          generatedAt: new Date().toISOString(),
          subject: subject,
          model: 'gemini-3-pro-preview',
          parseError: true
        }
      };
    }

    // Update progress
    if (quickGenerate) {
      await supabase
        .from('report_progress')
        .update({
          stage: 'finalizing',
          progress: 80,
          current_section: 'Saving report with charts...',
          updated_at: new Date().toISOString()
        })
        .eq('slug', slug);
    }

    const reportTitle = reportData.reportTitle || reportData.title || subject || `Report: ${slug}`;

    // Create the report content structure (ComparisonReport format)
    const reportContent = {
      reportTitle,
      title: reportTitle,
      executive_summary: reportData.executive_summary || reportData.summary,
      sections: reportData.sections || [],
      analyst_quotes: reportData.analyst_quotes || [],
      sentiment_analysis: reportData.sentiment_analysis,
      innovation_analysis: reportData.innovation_analysis,
      partners: reportData.partners,
      meta: {
        ...reportData.meta,
        report_type: reportType || 'analysis',
        subject: subject,
        generated_at: new Date().toISOString(),
        generation_method: 'structured',
        model: 'gemini-3-pro-preview'
      }
    };

    // Save directly to the report table
    if (quickGenerate && userId) {
      const { data: report, error: reportError } = await supabase
        .from('report')
        .insert({
          slug,
          title: reportTitle,
          content: reportContent,
          user_id: userId,
          status: 'published',
          report_type: reportType || 'comparison',
          generation_strategy: 'structured',
          has_charts: true,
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

      console.log(`[deep-research] Structured report saved: ${report.id}`);

      return new Response(
        JSON.stringify({
          success: true,
          reportId: report.id,
          slug: report.slug,
          title: reportTitle,
          status: 'completed',
          hasCharts: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Legacy behavior: save to deep_research_jobs table
    const { data: job, error: insertError } = await supabase
      .from('deep_research_jobs')
      .insert({
        slug,
        status: 'completed',
        input_prompt: researchPrompt,
        result: reportContent,
        citations: []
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
        content: reportContent,
        hasCharts: true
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
