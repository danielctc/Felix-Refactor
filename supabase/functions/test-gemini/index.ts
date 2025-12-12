// @ts-nocheck

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// JSON Repair function - handles common Gemini JSON issues
function repairJSON(text: string): { repaired: string; fixes: string[] } {
  const fixes: string[] = [];
  let repaired = text;
  
  // Remove markdown code blocks
  if (repaired.includes('```json')) {
    repaired = repaired.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    fixes.push('Removed markdown code blocks');
  }
  
  // Remove BOM and trim
  repaired = repaired.replace(/^\uFEFF/, '').trim();
  
  // Find JSON boundaries
  const firstBrace = repaired.indexOf('{');
  const lastBrace = repaired.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
    const extracted = repaired.substring(firstBrace, lastBrace + 1);
    if (extracted !== repaired) {
      repaired = extracted;
      fixes.push('Extracted JSON from surrounding text');
    }
  }
  
  // Fix trailing commas before closing braces/brackets
  const beforeTrailingComma = repaired;
  repaired = repaired.replace(/,(\s*[}\]])/g, '$1');
  if (repaired !== beforeTrailingComma) {
    fixes.push('Removed trailing commas');
  }
  
  // Fix unescaped newlines in strings
  const beforeNewlines = repaired;
  repaired = repaired.replace(/([^\\])\\n(?=.*")/g, '$1\\\\n');
  if (repaired !== beforeNewlines) {
    fixes.push('Fixed unescaped newlines');
  }
  
  // Fix single quotes to double quotes (careful with apostrophes)
  const beforeQuotes = repaired;
  repaired = repaired.replace(/'([^']+)':/g, '"$1":');
  repaired = repaired.replace(/:\s*'([^']*)'/g, ': "$1"');
  if (repaired !== beforeQuotes) {
    fixes.push('Fixed single quotes to double quotes');
  }
  
  return { repaired, fixes };
}

function safeJSONParse(text: string): { success: boolean; data?: any; error?: string; repairs?: string[] } {
  // Try direct parse first
  try {
    return { success: true, data: JSON.parse(text) };
  } catch (_e) {
    // Try with repairs
    const { repaired, fixes } = repairJSON(text);
    try {
      return { success: true, data: JSON.parse(repaired), repairs: fixes };
    } catch (e2) {
      const errMsg = e2 instanceof Error ? e2.message : String(e2);
      return { success: false, error: errMsg, repairs: fixes };
    }
  }
}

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
    
    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'GEMINI_API_KEY not configured',
        logs 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    log(`Starting Gemini 2.5 Flash test with ${timeout_ms}ms timeout`);
    log(`Prompt: ${prompt.substring(0, 100)}...`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      log('Timeout triggered - aborting request');
      controller.abort();
    }, timeout_ms);
    
    const payload = {
      contents: [
        {
          role: "user",
          parts: [{ text: `You are a helpful assistant. Always respond with valid JSON only, no markdown, no explanation.\n\n${prompt}` }]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 500
      }
    };
    
    log(`Payload: ${JSON.stringify(payload)}`);
    log('Sending request to Gemini...');
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    
    clearTimeout(timeoutId);
    
    log(`Response status: ${response.status}`);
    
    const responseText = await response.text();
    log(`Raw response length: ${responseText.length} chars`);
    
    if (!response.ok) {
      log(`Error response: ${responseText}`);
      return new Response(JSON.stringify({
        success: false,
        error: `Gemini API error: ${response.status}`,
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
      log('Gemini response envelope parsed successfully');
    } catch (parseError) {
      const errMsg = parseError instanceof Error ? parseError.message : String(parseError);
      log(`Failed to parse Gemini response envelope: ${errMsg}`);
      return new Response(JSON.stringify({
        success: false,
        error: 'Failed to parse Gemini response envelope',
        raw_response: responseText.substring(0, 1000),
        elapsed_ms: Date.now() - startTime,
        logs
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // Extract content from Gemini response
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    log(`Raw content extracted: ${content?.substring(0, 500)}...`);
    
    if (!content) {
      log('No content in Gemini response');
      return new Response(JSON.stringify({
        success: false,
        error: 'No content in Gemini response',
        raw_response: data,
        elapsed_ms: Date.now() - startTime,
        logs
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // Try to parse the content as JSON, with repair
    const parseResult = safeJSONParse(content);
    
    if (parseResult.success) {
      log(`Content parsed successfully${parseResult.repairs?.length ? ` with repairs: ${parseResult.repairs.join(', ')}` : ''}`);
    } else {
      log(`Failed to parse content even with repairs: ${parseResult.error}`);
    }
    
    const result = {
      success: true,
      gemini_response_ok: true,
      raw_content: content,
      content_parse_success: parseResult.success,
      parsed_content: parseResult.data,
      parse_error: parseResult.error,
      repairs_applied: parseResult.repairs || [],
      usage: data.usageMetadata,
      elapsed_ms: Date.now() - startTime,
      logs
    };
    
    log(`Test completed in ${result.elapsed_ms}ms`);
    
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
