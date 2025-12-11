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
      console.log(`Authenticated user: ${user.id}`);
    } else {
      console.log('Internal service call authenticated');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json() as { toolId: string; testParams?: Record<string, any> };
    const { toolId, testParams } = body;

    console.log(`Testing tool ID: ${toolId}`);

    // Fetch tool definition
    const { data: tool, error: toolError } = await supabase
      .from('c1_tools')
      .select('*')
      .eq('id', toolId)
      .single();

    if (toolError || !tool) {
      throw new Error(`Tool not found: ${toolId}`);
    }

    // Get default test params based on provider
    const params = testParams || getDefaultTestParams(tool.provider);

    // Execute tool via execute-tool function (uses service role key for internal call)
    const executeResponse = await supabase.functions.invoke('execute-tool', {
      body: {
        toolName: tool.name,
        params,
      },
    });

    console.log('Execute response:', { 
      data: executeResponse.data, 
      error: executeResponse.error 
    });

    const testPassed = executeResponse.data?.success === true;
    const errorMessage = executeResponse.data?.error || executeResponse.error?.message;

    // Update tool test status
    await supabase
      .from('c1_tools')
      .update({
        test_passed: testPassed,
        last_test_at: new Date().toISOString(),
      })
      .eq('id', toolId);

    console.log(`Tool test ${testPassed ? 'passed' : 'failed'}: ${tool.name}`);

    return new Response(
      JSON.stringify({
        success: testPassed,
        tool: tool.name,
        result: executeResponse.data?.result,
        error: errorMessage,
        test_params: params,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    console.error('Tool test error:', errorMessage);

    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function getDefaultTestParams(provider: string) {
  switch (provider) {
    case 'firecrawl':
      return {
        url: 'https://example.com',
        formats: ['markdown'],
      };
    
    case 'tavily':
      return {
        query: 'test query',
        max_results: 3,
      };
    
    case 'perplexity':
      return {
        query: 'What is TypeScript?',
        model: 'sonar',
      };
    
    case 'openai':
      return {
        prompt: 'Say "test successful" in JSON format',
        model: 'gpt-4o-mini',
        response_format: 'json_object',
      };
    
    default:
      return {};
  }
}
