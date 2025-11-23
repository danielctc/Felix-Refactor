import { retryWithBackoff } from '../_shared/retry-helper.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function buildSupabaseClient() {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration');
  }
  
  return createClient(supabaseUrl, supabaseKey);
}

async function parallelGet(endpoint: string): Promise<any> {
  const apiKey = Deno.env.get('PARALLEL_API_KEY');
  if (!apiKey) throw new Error('PARALLEL_API_KEY not configured');

  return await retryWithBackoff(async () => {
    const headers: Record<string, string> = {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
    };

    // Add beta headers for runs endpoint
    if (endpoint.includes('/runs/')) {
      headers['parallel-beta'] = 'findall-2025-09-15';
    }

    const response = await fetch(`https://api.parallel.ai${endpoint}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Parallel API error: ${response.status} - ${errorText}`);
    }

    return await response.json();
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = await buildSupabaseClient();

    const body = await req.json() as { list_id: string };
    const list_id = body.list_id;

    if (!list_id) {
      return new Response(
        JSON.stringify({ error: 'Missing list_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the prospect list
    const { data: prospectList, error: fetchError } = await supabase
      .from('prospect_lists')
      .select('*')
      .eq('id', list_id)
      .single();

    if (fetchError || !prospectList) {
      return new Response(
        JSON.stringify({ error: 'Prospect list not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!prospectList.run_id) {
      return new Response(
        JSON.stringify({ error: 'No run_id found for this list' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check status from Parallel API
    const statusData = await parallelGet(`/runs/${prospectList.run_id}`);
    console.log('Status check response:', JSON.stringify(statusData, null, 2));

    const status = statusData.status || statusData.state;
    let updateData: any = { updated_at: new Date().toISOString() };

    if (status === 'completed' || status === 'success') {
      updateData.status = 'completed';
      
      // Fetch results
      try {
        const resultsData = await parallelGet(`/runs/${prospectList.run_id}/results`);
        const results = resultsData.results || resultsData.data || [];
        
        if (results.length > 0) {
          updateData.result_count = results.length;
          
          // Insert prospect results
          const prospectResults = results.map((result: any, index: number) => ({
            list_id: prospectList.id,
            row_number: index + 1,
            name: result.name || null,
            company_name: result.company_name || result.organization || null,
            description: result.description || result.bio || null,
            website: result.website || result.linkedin_url || null,
            location: result.location || null,
            sector: result.sector || result.industry || null,
            funding_round: result.funding_round || null,
            funding_amount: result.funding_amount || null,
            enriched_data: result,
          }));

          const { error: insertError } = await supabase
            .from('prospect_results')
            .insert(prospectResults);

          if (insertError) {
            console.error('Error inserting prospect results:', insertError);
          }
        }
      } catch (resultError) {
        console.error('Error fetching results:', resultError);
      }
    } else if (status === 'failed' || status === 'error') {
      updateData.status = 'failed';
    } else if (status === 'running' || status === 'processing' || status === 'pending') {
      updateData.status = 'running';
    }

    // Update the prospect list
    const { error: updateError } = await supabase
      .from('prospect_lists')
      .update(updateData)
      .eq('id', prospectList.id);

    if (updateError) {
      console.error('Error updating prospect list:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update prospect list' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, status: updateData.status, list_id: prospectList.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Status check error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
