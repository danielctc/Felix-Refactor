import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  signals: string[];
  context?: string;
}

interface SignalAnalysis {
  signal: string;
  momentum: number;
  curiosity: number;
}

interface SignalHorizonResponse {
  signals: SignalAnalysis[];
  xLabel: string;
  yLabel: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get('Authorization');
    
    if (!authHeader) {
      console.error('[SignalHorizon] No authorization header');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    
    if (authError || !user) {
      console.error('[SignalHorizon] Invalid token:', authError?.message);
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`[SignalHorizon] Authenticated user: ${user.id}`);

    const body = await req.json();
    const { signals, context } = body as RequestBody;

    if (!signals || signals.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Signals list is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const perplexityApiKey = Deno.env.get('PERPLEXITY_API_KEY');
    if (!perplexityApiKey) {
      return new Response(
        JSON.stringify({ error: 'Perplexity API key not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = `You are an expert technology trend analyst specialising in emerging signals and innovations.
Analyse signals on two axes:
- Social momentum: Community engagement, discussion volume (0-100)
- AI curiosity: Research interest, development activity (0-100)

Use UK English spelling throughout your response.

Return ONLY valid JSON matching this structure:
{
  "signals": [
    {
      "signal": "string",
      "momentum": number (0-100),
      "curiosity": number (0-100)
    }
  ],
  "xLabel": "Social momentum",
  "yLabel": "AI curiosity"
}`;

    const userPrompt = `Analyse these emerging signals and score them on social momentum and AI curiosity:
${signals.join(', ')}
${context ? `\n\nAdditional context: ${context}` : ''}

Return the analysis as JSON with signal name, social momentum score (0-100), and AI curiosity score (0-100).`;

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${perplexityApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.2,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Perplexity API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: 'Failed to analyse signals' }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await response.json() as any;
    const content = result.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in response');
    }

    // Extract JSON from markdown code blocks if present
    let jsonContent = content;
    const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      jsonContent = jsonMatch[1];
    }

    const analysisResult: SignalHorizonResponse = JSON.parse(jsonContent);

    return new Response(
      JSON.stringify(analysisResult),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-signal-horizon:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
