import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

serve(async (req) => {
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

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const systemPrompt = `You are a technology adoption analyst specializing in determining where technologies sit on the adoption lifecycle curve.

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

    console.log('Calling Lovable AI for adoption analysis...');
    
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-pro',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Payment required. Please add credits to your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json() as AIResponseData;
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

    // Cache the analysis in database
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    await supabase.from('technology_adoption_analysis').insert({
      technology: analysisData.technology,
      industry: industry || null,
      analysis: analysisData,
      confidence_score: analysisData.stageConfidence,
    });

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
