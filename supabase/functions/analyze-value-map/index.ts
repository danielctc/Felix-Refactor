const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  options: string[];
  context?: string;
}

interface ValueMapResponse {
  options: Array<{
    name: string;
    ease: number;
    impact: number;
    traction: number;
    notes: string;
  }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { options, context = '' } = body as RequestBody;

    if (!options || options.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Options list is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
    if (!PERPLEXITY_API_KEY) {
      throw new Error('PERPLEXITY_API_KEY not configured');
    }

    const systemPrompt = `You are analysing strategic options or projects.

Task:
For each option, score on three 0–100 scales:
- Ease: how easy is it to implement, given available resources and skills?
- Impact: potential business or strategic value.
- Traction: existing market adoption or momentum (0 if brand new, 100 if widely adopted).

Provide a brief note explaining each score.

Use UK English spelling throughout your response.

Return only valid JSON:

{
  "options": [
    {
      "name": "...",
      "ease": 0-100,
      "impact": 0-100,
      "traction": 0-100,
      "notes": "..."
    }
  ]
}`;

    const userPrompt = `Analyze these options: ${options.join(', ')}${context ? `\n\nContext: ${context}` : ''}`;

    console.log('[ValueMap] Calling Perplexity API...');
    
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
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
      console.error('[ValueMap] Perplexity API error:', errorText);
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in Perplexity response');
    }

    // Extract JSON from markdown code blocks if present
    let jsonStr = content;
    const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }

    const analysis: ValueMapResponse = JSON.parse(jsonStr);

    console.log('[ValueMap] Analysis complete');

    return new Response(
      JSON.stringify(analysis),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[ValueMap] Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
