import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Poll Deep Research Edge Function
 * Retrieves status and results of deep research jobs
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { jobId, slug } = await req.json();
    
    if (!jobId && !slug) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: jobId or slug' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase REST API
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    console.log(`[poll-deep-research] Polling job: ${jobId || slug}`);

    // Query the job
    let queryPath = '/deep_research_jobs?select=*';
    if (jobId) {
      queryPath += `&id=eq.${jobId}`;
    } else {
      queryPath += `&slug=eq.${slug}&order=created_at.desc&limit=1`;
    }

    const response = await fetch(`${supabaseUrl}/rest/v1${queryPath}`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[poll-deep-research] Query error:', errorText);
      return new Response(
        JSON.stringify({ error: 'Failed to query job' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const jobs = await response.json();
    
    if (!jobs || jobs.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Job not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const job = jobs[0];
    console.log(`[poll-deep-research] Job status: ${job.status}`);

    return new Response(
      JSON.stringify({
        success: true,
        jobId: job.id,
        slug: job.slug,
        status: job.status,
        content: job.result?.content || null,
        citations: job.citations || [],
        error: job.error,
        createdAt: job.created_at,
        updatedAt: job.updated_at
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[poll-deep-research] Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
