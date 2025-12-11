// @ts-nocheck
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    // Authentication check - allow service role (internal calls) or authenticated users
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized - Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Check if it's a service role call (internal function-to-function)
    const isServiceRole = token === supabaseServiceKey;
    
    let userId: string | null = null;
    
    if (!isServiceRole) {
      // Validate user JWT for external calls
      const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
      const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
      
      if (authError || !user) {
        console.error('Authentication failed:', authError?.message);
        return new Response(
          JSON.stringify({ success: false, error: 'Unauthorized - Invalid token' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      userId = user.id;
      console.log(`Authenticated user: ${userId}`);
    } else {
      console.log('Internal service call authenticated');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json() as { toolName: string; params?: Record<string, any> };
    const { toolName, params = {} } = body;

    console.log(`Executing tool: ${toolName}`, params);

    // Fetch tool definition (don't filter by is_active to allow testing)
    const { data: tool, error: toolError } = await supabase
      .from('c1_tools')
      .select('*')
      .eq('name', toolName)
      .single();

    if (toolError || !tool) {
      console.error('Tool fetch error:', toolError);
      throw new Error(`Tool "${toolName}" not found: ${toolError?.message || 'Unknown error'}`);
    }

    console.log(`Found tool: ${tool.name}, provider: ${tool.provider}, requires_api_key: ${tool.requires_api_key}`);

    // Execute tool based on provider
    let result;
    const apiKey = tool.api_key_env_var ? Deno.env.get(tool.api_key_env_var) : null;

    console.log(`API key check: requires=${tool.requires_api_key}, env_var=${tool.api_key_env_var}, has_key=${!!apiKey}`);

    if (tool.requires_api_key && !apiKey) {
      throw new Error(`API key ${tool.api_key_env_var} not configured in environment`);
    }

    switch (tool.provider) {
      case 'firecrawl':
        result = await executeFirecrawl(params, apiKey!);
        break;
      
      case 'tavily':
        result = await executeTavily(params, apiKey!);
        break;
      
      case 'perplexity':
        result = await executePerplexity(params, apiKey!);
        break;
      
      case 'openai':
        result = await executeOpenAI(params, apiKey!);
        break;
      
      default:
        throw new Error(`Unknown provider: ${tool.provider}`);
    }

    const duration = Date.now() - startTime;

    // Log execution with user attribution
    await supabase.from('c1_tool_executions').insert({
      tool_id: tool.id,
      input_params: params,
      output_result: result,
      success: true,
      duration_ms: duration,
      user_id: userId, // Track which user made the call (null for internal calls)
    });

    console.log(`Tool ${toolName} executed successfully in ${duration}ms`);

    return new Response(
      JSON.stringify({ success: true, result, duration_ms: duration }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    console.error('Tool execution error:', errorMessage);

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        duration_ms: duration 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function executeFirecrawl(params: any, apiKey: string) {
  const response = await fetch('https://api.firecrawl.dev/v0/scrape', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url: params.url,
      formats: params.formats || ['markdown'],
    }),
  });

  if (!response.ok) {
    throw new Error(`Firecrawl API error: ${response.statusText}`);
  }

  return await response.json();
}

async function executeTavily(params: any, apiKey: string) {
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      api_key: apiKey,
      query: params.query,
      max_results: params.max_results || 5,
    }),
  });

  if (!response.ok) {
    throw new Error(`Tavily API error: ${response.statusText}`);
  }

  return await response.json();
}

async function executePerplexity(params: any, apiKey: string) {
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: params.model || 'llama-3.1-sonar-small-128k-online',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful research assistant. Provide concise and accurate answers.'
        },
        {
          role: 'user',
          content: params.query
        }
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Perplexity API error response:', errorText);
    throw new Error(`Perplexity API error: ${response.statusText}`);
  }

  return await response.json();
}

async function executeOpenAI(params: any, apiKey: string) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: params.model || 'gpt-5-2025-08-07',
      messages: [
        { role: 'user', content: params.prompt }
      ],
      max_completion_tokens: params.max_tokens || 4096,
      response_format: params.response_format === 'json_object' 
        ? { type: 'json_object' } 
        : undefined,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('OpenAI API error response:', errorText);
    throw new Error(`OpenAI API error: ${response.status} - ${response.statusText}`);
  }

  return await response.json();
}
