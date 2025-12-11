import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  vendors: string[];
  context?: string;
}

interface TechFitResponse {
  axis: {
    x_label: string;
    y_label: string;
  };
  vendors: Array<{
    name: string;
    customer_proof: number;
    execution_strength: number;
    notes: string;
  }>;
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
      console.error('[TechFit] No authorization header');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    
    if (authError || !user) {
      console.error('[TechFit] Invalid token:', authError?.message);
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`[TechFit] Authenticated user: ${user.id}`);
    const body = await req.json();
    const { vendors, context = '' } = body as RequestBody;

    if (!vendors || vendors.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Vendors list is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
    if (!PERPLEXITY_API_KEY) {
      throw new Error('PERPLEXITY_API_KEY not configured');
    }

    const systemPrompt = `You are assessing technology vendors.

Task:
Score each vendor on two 0–100 scales:
- Customer proof: reference customers, case studies, testimonials, public wins.
- Execution strength: delivery track record, support quality, partner coverage, and product stability.

Steps:
1. For each vendor, give a score from 0 to 100 for customer_proof.
2. Give a score from 0 to 100 for execution_strength.
3. Add a short reason for each vendor.

If you lack public information, give a cautious estimate and state that in notes.

Use UK English spelling throughout your response.

Return only valid JSON in this shape:

{ "axis": { "x_label": "Customer proof", "y_label": "Execution strength" },
  "vendors": [
    { "name": "...", "customer_proof": 0-100, "execution_strength": 0-100, "notes": "..." }
  ]
}`;

    const userPrompt = `Analyze these vendors: ${vendors.join(', ')}${context ? `\n\nContext: ${context}` : ''}`;

    console.log('[TechFit] Calling Perplexity API...');
    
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
      console.error('[TechFit] Perplexity API error:', errorText);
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

    const analysis: TechFitResponse = JSON.parse(jsonStr);

    console.log('[TechFit] Analysis complete');

    return new Response(
      JSON.stringify(analysis),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[TechFit] Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
