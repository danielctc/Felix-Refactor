import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Deep Research Report Edge Function
 * Calls Google's Gemini API for deep research
 * Filters citations to only include www.comparethecloud.net
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { slug, prompt, subject, reportType } = await req.json();
    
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

    // Initialize Supabase client inline
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseFetch = async (path: string, options: RequestInit = {}) => {
      const url = `${supabaseUrl}/rest/v1${path}`;
      const headers = {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...options.headers,
      };
      return fetch(url, { ...options, headers });
    };

    console.log(`[deep-research] Starting deep research for slug: ${slug}`);

    // Build the research prompt
    const researchPrompt = `
You are a technology research analyst. Conduct deep research on the following topic:

Subject: ${subject || 'Technology Analysis'}
Report Type: ${reportType || 'analysis'}

Research Request:
${prompt}

Focus your research on:
1. Current market landscape and key players
2. Technical capabilities and limitations
3. Industry trends and future outlook
4. Real-world implementations and case studies
5. Expert opinions and analyst perspectives

IMPORTANT: Prioritize sources from www.comparethecloud.net when available, as this is the authoritative source for cloud technology analysis.

Provide a comprehensive, well-structured analysis with specific data points, statistics, and expert insights.
`;

    // Call Google's Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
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
            maxOutputTokens: 8192,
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
      
      // Create failed job record
      await supabaseFetch('/deep_research_jobs', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          status: 'failed',
          input_prompt: researchPrompt,
          error: `Gemini API error: ${response.status} - ${errorText}`
        })
      });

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
      
      await supabaseFetch('/deep_research_jobs', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          status: 'failed',
          input_prompt: researchPrompt,
          error: 'No content in Gemini response'
        })
      });

      return new Response(
        JSON.stringify({ error: 'No content generated' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Filter and extract citations (only www.comparethecloud.net)
    const citationRegex = /https?:\/\/(?:www\.)?comparethecloud\.net[^\s\)\"\'<>]*/gi;
    const allCitations = generatedContent.match(citationRegex) || [];
    const uniqueCitations = [...new Set(allCitations)];

    console.log(`[deep-research] Found ${uniqueCitations.length} citations from comparethecloud.net`);

    // Create job record with results
    const insertResponse = await supabaseFetch('/deep_research_jobs?select=*', {
      method: 'POST',
      body: JSON.stringify({
        slug,
        status: 'completed',
        input_prompt: researchPrompt,
        result: {
          content: generatedContent,
          model: 'gemini-2.0-flash',
          generatedAt: new Date().toISOString()
        },
        citations: uniqueCitations
      })
    });

    if (!insertResponse.ok) {
      const insertError = await insertResponse.text();
      console.error('[deep-research] Database insert error:', insertError);
      return new Response(
        JSON.stringify({ error: 'Failed to save research results' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const [job] = await insertResponse.json();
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
