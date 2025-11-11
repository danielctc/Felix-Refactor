const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  technology: string;
  industry?: string;
  context?: string;
}

interface AIResponseData {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

async function tryPerplexity(systemPrompt: string, userPrompt: string): Promise<AIResponseData | null> {
  const apiKey = Deno.env.get('PERPLEXITY_API_KEY');
  if (!apiKey) {
    console.log('Perplexity API key not configured');
    return null;
  }
  
  try {
    console.log('Trying Perplexity API...');
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar-pro', // Updated from deprecated llama-3.1-sonar-* models (2025)
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.2,
        max_tokens: 2000,
      }),
    });
    
    if (response.ok) {
      console.log('✓ Perplexity succeeded');
      return await response.json() as AIResponseData;
    }
    console.warn('✗ Perplexity failed:', response.status, await response.text());
    return null;
  } catch (error) {
    console.error('Perplexity error:', error);
    return null;
  }
}

async function tryOpenAI(systemPrompt: string, userPrompt: string): Promise<AIResponseData | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    console.log('OpenAI API key not configured');
    return null;
  }
  
  try {
    console.log('Trying OpenAI API...');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-2025-08-07',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_completion_tokens: 2000,
      }),
    });
    
    if (response.ok) {
      const data = await response.json() as AIResponseData;
      console.log('✓ OpenAI succeeded');
      console.log('OpenAI response structure:', JSON.stringify({
        hasChoices: !!data.choices,
        choicesLength: data.choices?.length,
        firstChoice: data.choices?.[0] ? {
          hasMessage: !!data.choices[0].message,
          hasContent: !!data.choices[0].message?.content,
          contentLength: data.choices[0].message?.content?.length
        } : null
      }));
      return data;
    }
    console.warn('✗ OpenAI failed:', response.status, await response.text());
    return null;
  } catch (error) {
    console.error('OpenAI error:', error);
    return null;
  }
}

async function tryLovableAI(systemPrompt: string, userPrompt: string): Promise<AIResponseData | null> {
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) {
    console.log('Lovable AI key not configured');
    return null;
  }
  
  try {
    console.log('Trying Lovable AI Gateway...');
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      }),
    });
    
    if (response.ok) {
      console.log('✓ Lovable AI succeeded');
      return await response.json() as AIResponseData;
    }
    console.warn('✗ Lovable AI failed:', response.status, await response.text());
    return null;
  } catch (error) {
    console.error('Lovable AI error:', error);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as RequestBody;
    const { technology, industry, context } = body;

    if (!technology) {
      return new Response(
        JSON.stringify({ error: 'Technology name is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = `You are a technology adoption analyst with access to real-time market data, specializing in determining where technologies sit on the adoption lifecycle curve.

Given a technology, analyze its current adoption stage using the Rogers' Diffusion of Innovations framework:
- Innovators (2.5%): Technology enthusiasts, risk-takers, first to adopt
- Early Adopters (13.5%): Visionaries, opinion leaders, willing to take calculated risks
- Early Majority (34%): Pragmatists, need proven results before adopting
- Late Majority (34%): Conservatives, adopt when it becomes standard
- Laggards (16%): Skeptics, adopt only when forced or no alternatives exist

Return a JSON object with this EXACT structure:
{
  "technology": "string",
  "currentStage": "innovators|early_adopters|early_majority|late_majority|laggards",
  "stageConfidence": number (0-100),
  "maturityScore": number (0-100),
  "adoptionVelocity": "slow|moderate|rapid",
  "marketPenetration": number (0-100),
  "indicators": {
    "innovationSignals": ["signal1", "signal2", "signal3"],
    "marketSignals": ["signal1", "signal2", "signal3"],
    "competitiveSignals": ["signal1", "signal2", "signal3"]
  },
  "reasoning": "string (2-3 sentences explaining your analysis)",
  "dataPoints": {
    "sCurve": [
      { "stage": "Innovators", "value": number (0-100) },
      { "stage": "Early Adopters", "value": number },
      { "stage": "Early Majority", "value": number },
      { "stage": "Late Majority", "value": number },
      { "stage": "Laggards", "value": number }
    ],
    "bellCurve": [
      { "stage": "Innovators", "value": number (0-50, represents percentage of adopters) },
      { "stage": "Early Adopters", "value": number },
      { "stage": "Early Majority", "value": number },
      { "stage": "Late Majority", "value": number },
      { "stage": "Laggards", "value": number }
    ]
  }
}

For dataPoints:
- sCurve values should be cumulative (5, 18, 50, 84, 100 for typical distribution)
- bellCurve values should represent the percentage of each group (2.5, 13.5, 34, 34, 16 for typical distribution)
- Adjust based on where the technology currently sits

Be precise and evidence-based. Consider factors like:
- Years since introduction
- Market penetration metrics
- Number of implementations/deployments
- Ecosystem maturity
- Industry standardization
- Regulatory status
- Competitive landscape
- Barrier to entry/complexity`;

    const userPrompt = `Analyze the adoption stage for: ${technology}
${industry ? `Industry: ${industry}` : ''}
${context ? `Additional context: ${context}` : ''}

Provide a comprehensive analysis with specific evidence and data points.`;

    console.log('Starting AI provider failover chain...');
    
    // Try providers in order: Perplexity → OpenAI → Lovable AI
    let aiData: AIResponseData | null = null;
    let providerUsed = 'none';

    aiData = await tryPerplexity(systemPrompt, userPrompt);
    if (aiData) providerUsed = 'Perplexity';

    if (!aiData) {
      aiData = await tryOpenAI(systemPrompt, userPrompt);
      if (aiData) providerUsed = 'OpenAI';
    }

    if (!aiData) {
      aiData = await tryLovableAI(systemPrompt, userPrompt);
      if (aiData) providerUsed = 'Lovable AI';
    }

    if (!aiData) {
      console.error('All AI providers failed');
      return new Response(
        JSON.stringify({ 
          error: 'All AI providers unavailable. Please check API keys or try again later.' 
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`✓ Analysis completed using: ${providerUsed}`);
    const content = aiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    console.log('AI response received:', content.substring(0, 200));

    // Parse JSON from markdown code blocks if present
    let analysisData: any;
    try {
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : content;
      analysisData = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      throw new Error('Invalid JSON response from AI');
    }

    // Validate required fields
    const requiredFields = ['technology', 'currentStage', 'stageConfidence', 'maturityScore', 'adoptionVelocity', 'marketPenetration', 'indicators', 'reasoning', 'dataPoints'];
    for (const field of requiredFields) {
      if (!(field in analysisData)) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    return new Response(
      JSON.stringify(analysisData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-adoption-stage:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
