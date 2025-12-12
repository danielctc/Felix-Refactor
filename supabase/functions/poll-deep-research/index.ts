// @ts-nocheck
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Poll Deep Research Edge Function
 * Retrieves status and results of deep research jobs
 */
Deno.serve(async (req) => {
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

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`[poll-deep-research] Polling for jobId: ${jobId || 'N/A'}, slug: ${slug || 'N/A'}`);

    // Query job by ID or slug
    let query = supabase.from('deep_research_jobs').select('*');
    
    if (jobId) {
      query = query.eq('id', jobId);
    } else if (slug) {
      query = query.eq('slug', slug).order('created_at', { ascending: false }).limit(1);
    }

    const { data: jobs, error: queryError } = await query;

    if (queryError) {
      console.error('[poll-deep-research] Query error:', queryError);
      return new Response(
        JSON.stringify({ error: 'Failed to query job status' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!jobs || jobs.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Job not found', status: 'not_found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const job = jobs[0];

    console.log(`[poll-deep-research] Job status: ${job.status}`);

    return new Response(
      JSON.stringify({
        jobId: job.id,
        slug: job.slug,
        status: job.status,
        content: job.result?.content || null,
        citations: job.citations || [],
        error: job.error || null,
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
