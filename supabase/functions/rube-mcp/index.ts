// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RubeMcpRequest {
  query?: string;
}

type RubeMcpResponse = {
  id?: string;
  [key: string]: unknown;
};

function parseRubeMcpRequest(raw: unknown): RubeMcpRequest | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const queryValue = candidate.query;

  if (queryValue === undefined) {
    return {};
  }

  if (typeof queryValue !== 'string') {
    return null;
  }

  const query = queryValue.trim();
  return query ? { query } : {};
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

    let parsedBody: unknown;
    try {
      parsedBody = await req.json();
    } catch (error) {
      console.error('Failed to parse request body for rube-mcp:', error);
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = parseRubeMcpRequest(parsedBody);

    if (!body) {
      return new Response(
        JSON.stringify({ error: 'Invalid request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { query } = body ?? {};
    
    console.log('🔍 [Rube-MCP] Incoming request from user:', user.id);
    console.log('🔍 [Rube-MCP] Query:', query || 'test connection');
    
    const rubeMcpUrl = Deno.env.get('RUBE_MCP_API_URL');
    const rubeMcpToken = Deno.env.get('RUBE_MCP_TOKEN');

    if (!rubeMcpUrl || !rubeMcpToken) {
      throw new Error('Rube MCP credentials not configured');
    }

    console.log('🔍 [Rube-MCP] Calling Rube MCP API:', rubeMcpUrl);
    
    const response = await fetch(rubeMcpUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${rubeMcpToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        query: body.query || 'test connection',
      }),
    });

    console.log('🔍 [Rube-MCP] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [Rube-MCP] API error:', response.status, errorText);
      throw new Error(`Rube MCP API error: ${response.status} - ${errorText}`);
    }

    const data = (await response.json()) as RubeMcpResponse;
    console.log('✅ [Rube-MCP] Response received, keys:', Object.keys(data).join(', '));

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