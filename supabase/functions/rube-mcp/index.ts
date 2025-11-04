import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RubeMcpRequest {
  query?: string;
}

function parseRubeMcpRequest(payload: unknown): RubeMcpRequest {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid request payload');
  }

  const { query } = payload as { query?: unknown };

  if (query !== undefined && typeof query !== 'string') {
    throw new Error('Query must be a string when provided');
  }

  return { query: typeof query === 'string' ? query : undefined };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    let request: RubeMcpRequest;
    try {
      const body = await req.json();
      request = parseRubeMcpRequest(body);
    } catch (parseError) {
      const message = parseError instanceof Error ? parseError.message : 'Invalid request payload';
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    const rubeMcpUrl = Deno.env.get('RUBE_MCP_API_URL');
    const rubeMcpToken = Deno.env.get('RUBE_MCP_TOKEN');

    if (!rubeMcpUrl || !rubeMcpToken) {
      throw new Error('Rube MCP credentials not configured');
    }

    console.log('Calling Rube MCP API:', rubeMcpUrl);
    
    const response = await fetch(rubeMcpUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${rubeMcpToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        query: request.query || 'test connection',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Rube MCP error:', response.status, errorText);
      throw new Error(`Rube MCP API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Rube MCP response:', data);

    return new Response(
      JSON.stringify(data),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});