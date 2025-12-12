// @ts-nocheck

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  const logs: string[] = [];
  
  const log = (msg: string) => {
    const elapsed = Date.now() - startTime;
    const logMsg = `[${elapsed}ms] ${msg}`;
    logs.push(logMsg);
    console.log(logMsg);
  };

  try {
    const { timeout_ms = 60000, prompt = "Return a valid JSON object with status 'ok' and timestamp" } = await req.json().catch(() => ({}));
    
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'OPENAI_API_KEY not configured',
        logs 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    log(`Starting OpenAI GPT-5.2 test with ${timeout_ms}ms timeout`);
    log(`Prompt: ${prompt.substring(0, 100)}...`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      log('Timeout triggered - aborting request');
      controller.abort();
    }, timeout_ms);
    
    const payload = {
      model: "gpt-5-2025-08-07",
      messages: [
        { 
          role: "system", 
          content: "You are a helpful assistant. Always respond with valid JSON. Keep responses concise." 
        },
        { 
          role: "user", 
          content: prompt 
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 500
    };
    
    log(`Payload: ${JSON.stringify(payload)}`);
    log('Sending request to OpenAI...');
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    log(`Response status: ${response.status}`);
    
    const responseText = await response.text();
    log(`Raw response length: ${responseText.length} chars`);
    
    if (!response.ok) {
      log(`Error response: ${responseText}`);
      return new Response(JSON.stringify({
        success: false,
        error: `OpenAI API error: ${response.status}`,
        response_status: response.status,
        response_body: responseText,
        elapsed_ms: Date.now() - startTime,
        logs
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    let data;
    try {
      data = JSON.parse(responseText);
      log('Response parsed successfully');
    } catch (parseError) {
      const errMsg = parseError instanceof Error ? parseError.message : String(parseError);
      log(`Failed to parse response: ${errMsg}`);
      return new Response(JSON.stringify({
        success: false,
        error: 'Failed to parse OpenAI response',
        raw_response: responseText.substring(0, 1000),
        elapsed_ms: Date.now() - startTime,
        logs
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    const content = data.choices?.[0]?.message?.content;
    log(`Content extracted: ${content?.substring(0, 200)}...`);
    
    let parsedContent;
    try {
      parsedContent = JSON.parse(content);
      log('Content JSON parsed successfully');
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : String(e);
      log(`Content is not valid JSON: ${errMsg}`);
      parsedContent = null;
    }
    
    const result = {
      success: true,
      model: data.model,
      usage: data.usage,
      raw_content: content,
      parsed_content: parsedContent,
      content_is_valid_json: parsedContent !== null,
      elapsed_ms: Date.now() - startTime,
      logs
    };
    
    log(`Test completed successfully in ${result.elapsed_ms}ms`);
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    const elapsed = Date.now() - startTime;
    const errMsg = error instanceof Error ? error.message : String(error);
    const errName = error instanceof Error ? error.name : 'UnknownError';
    log(`Error: ${errMsg}`);
    
    const isTimeout = errName === 'AbortError' || errMsg?.includes('abort');
    
    return new Response(JSON.stringify({
      success: false,
      error: errMsg,
      is_timeout: isTimeout,
      elapsed_ms: elapsed,
      logs
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
