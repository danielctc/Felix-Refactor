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

    // Add beta header for FindAll API
    if (endpoint.includes('/findall/')) {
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

    // Check status from Parallel FindAll API
    const findallData = await parallelGet(`/v1beta/findall/runs/${prospectList.run_id}`);
    console.log('FindAll status response:', JSON.stringify(findallData, null, 2));

    // Determine completion status - status is nested in the response
    const statusData = findallData.status || {};
    const isComplete = statusData.is_active === false;
    const status = statusData.status;
    
    let updateData: any = { updated_at: new Date().toISOString() };

    if (isComplete && status === 'completed') {
      updateData.status = 'completed';
      
      // Fetch the actual results from the results endpoint
      try {
        const resultsData = await parallelGet(`/v1beta/findall/runs/${prospectList.run_id}/result`);
        console.log('FindAll results response:', JSON.stringify(resultsData, null, 2));
        
        // The API returns { run: {...}, candidates: [...] }
        const candidates = resultsData.candidates || [];
        
        // Filter to only matched candidates
        const matchedCandidates = candidates.filter((c: any) => c.match_status === 'matched');
        
        if (matchedCandidates.length > 0) {
          updateData.result_count = matchedCandidates.length;
          
          // Insert prospect results
          const prospectResults = matchedCandidates.map((candidate: any, index: number) => ({
            list_id: prospectList.id,
            row_number: index + 1,
            name: candidate.name || null,
            company_name: candidate.name || null,
            description: candidate.description || null,
            website: candidate.url || null,
            location: candidate.output?.location || null,
            sector: candidate.output?.sector || candidate.output?.industry || null,
            funding_round: candidate.output?.funding_round || null,
            funding_amount: candidate.output?.funding_amount || null,
            enriched_data: candidate,
          }));

          const { error: insertError } = await supabase
            .from('prospect_results')
            .insert(prospectResults);

          if (insertError) {
            console.error('Error inserting prospect results:', insertError);
          } else {
            console.log(`Successfully inserted ${matchedCandidates.length} prospect results`);
          }
        } else {
          console.log('No matched candidates found');
          updateData.result_count = 0;
        }
      } catch (error) {
        console.error('Error fetching results:', error);
        // Still mark as completed even if results fetch fails
      }
    } else if (status === 'failed' || status === 'error') {
      updateData.status = 'failed';
    } else if (findallData.is_active || findallData.are_enrichments_active) {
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
