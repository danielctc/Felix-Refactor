import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  technology: string;
  industry?: string;
  benchmarks?: string[];
}

interface BenchmarkData {
  technology: string;
  timeToInnovators: number; // Years to reach 2.5%
  timeToEarlyAdopters: number; // Years to reach 16%
  timeToEarlyMajority: number; // Years to reach 50%
  timeToLateMajority: number; // Years to reach 84%
  adoptionVelocity: string;
  peakYear: number;
  currentPenetration: number;
  dataPoints: Array<{ year: number; penetration: number }>;
}

interface AIResponseData {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

// Try Perplexity API
async function tryPerplexity(prompt: string): Promise<AIResponseData | null> {
  const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
  if (!PERPLEXITY_API_KEY) {
    console.log('Perplexity API key not configured');
    return null;
  }

  try {
    console.log('Calling Perplexity API...');
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [
          { role: 'system', content: 'You are a technology adoption research analyst. Provide precise, data-driven insights about technology adoption timelines based on historical market data, industry reports, and adoption patterns. Use UK English spelling throughout your response.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      console.error('Perplexity API error:', response.status, await response.text());
      return null;
    }

    return await response.json() as AIResponseData;
  } catch (error) {
    console.error('Perplexity request failed:', error);
    return null;
  }
}

// Try OpenAI API
async function tryOpenAI(prompt: string): Promise<AIResponseData | null> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.log('OpenAI API key not configured');
    return null;
  }

  try {
    console.log('Calling OpenAI API...');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-2025-08-07',
        messages: [
          { role: 'system', content: 'You are a technology adoption research analyst. Provide precise, data-driven insights about technology adoption timelines based on historical market data, industry reports, and adoption patterns. Use UK English spelling throughout your response.' },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 4000,
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, await response.text());
      return null;
    }

    return await response.json() as AIResponseData;
  } catch (error) {
    console.error('OpenAI request failed:', error);
    return null;
  }
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get('Authorization');
    
    if (!authHeader) {
      console.error('[AdoptionBenchmarks] No authorization header');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    
    if (authError || !user) {
      console.error('[AdoptionBenchmarks] Invalid token:', authError?.message);
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`[AdoptionBenchmarks] Authenticated user: ${user.id}`);

    const { technology, industry, benchmarks } = await req.json() as RequestBody;

    if (!technology) {
      return new Response(
        JSON.stringify({ error: 'Technology parameter is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Analyzing benchmarks for:', technology, 'in', industry);

    // Default benchmarks if not provided
    const defaultBenchmarks = industry === 'Enterprise Infrastructure' 
      ? ['HP-UX', 'Oracle Solaris', 'x86 Servers', 'Mainframes', 'Cloud Infrastructure']
      : ['Similar Technology A', 'Similar Technology B', 'Similar Technology C'];

    const benchmarksList = benchmarks && benchmarks.length > 0 ? benchmarks : defaultBenchmarks;

    // Build comprehensive prompt
    const prompt = `Analyze the adoption lifecycle timelines for the following technologies in the ${industry || 'general'} market:

PRIMARY TECHNOLOGY: ${technology}

BENCHMARK TECHNOLOGIES:
${benchmarksList.map((b, i) => `${i + 1}. ${b}`).join('\n')}

For each technology, provide:
1. Historical adoption timeline data:
   - Year technology was introduced/became commercially available
   - Years to reach each adoption milestone (2.5%, 16%, 50%, 84%)
   - Peak adoption velocity year
   - Current market penetration percentage

2. Adoption velocity classification (slow/moderate/rapid)

3. Key factors that influenced adoption speed:
   - Market readiness
   - Competitive landscape
   - Economic conditions
   - Technical barriers
   - Industry-specific factors

4. Comparative insights:
   - How does the primary technology's trajectory compare to benchmarks?
   - Which benchmark is most similar in adoption pattern?
   - What explains differences in adoption speed?

Return the data in this JSON structure:
{
  "primaryTechnology": {
    "name": "${technology}",
    "introduced": <year>,
    "timeToInnovators": <years to 2.5%>,
    "timeToEarlyAdopters": <years to 16%>,
    "timeToEarlyMajority": <years to 50%>,
    "timeToLateMajority": <years to 84%>,
    "adoptionVelocity": "slow|moderate|rapid",
    "peakYear": <year of peak adoption rate>,
    "currentPenetration": <current market penetration %>,
    "dataPoints": [
      { "year": <year>, "penetration": <% value> }
      // Array of historical data points from introduction to current
    ]
  },
  "benchmarks": [
    {
      "technology": "<benchmark name>",
      "introduced": <year>,
      "timeToInnovators": <years>,
      "timeToEarlyAdopters": <years>,
      "timeToEarlyMajority": <years>,
      "timeToLateMajority": <years>,
      "adoptionVelocity": "slow|moderate|rapid",
      "peakYear": <year>,
      "currentPenetration": <%>,
      "dataPoints": [
        { "year": <year>, "penetration": <% value> }
      ]
    }
  ],
  "insights": {
    "summary": "<2-3 sentence comparative summary>",
    "mostSimilar": "<which benchmark is most similar>",
    "keyDifferences": ["<difference 1>", "<difference 2>", "<difference 3>"],
    "strategicImplications": "<strategic insights for decision makers>"
  }
}

Use real historical data where available. For technologies still in early adoption, provide estimates based on comparable technologies and current market signals.`;

    // Try providers in failover chain
    let aiResponse = await tryPerplexity(prompt);
    if (!aiResponse) {
      console.log('⚠️ Perplexity failed, trying OpenAI as fallback...');
      aiResponse = await tryOpenAI(prompt);
    }

    if (!aiResponse) {
      return new Response(
        JSON.stringify({ 
          error: 'All AI providers unavailable. Please ensure PERPLEXITY_API_KEY and OPENAI_API_KEY are configured.',
          help: 'Go to Cloud → Edge Functions → Secrets to add your API keys.'
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract and parse response
    const content = aiResponse.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('No content in AI response');
    }

    console.log('AI response received, parsing...');

    // Robust JSON extraction with multiple strategies
    let result;
    
    // Strategy 1: Extract from markdown code blocks
    const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        result = JSON.parse(jsonMatch[1].trim());
        console.log('✅ Parsed from code fence');
      } catch (e) {
        console.log('Code fence parsing failed:', (e as Error).message);
      }
    }
    
    // Strategy 2: Find valid JSON by counting braces
    if (!result) {
      const firstBrace = content.indexOf('{');
      if (firstBrace !== -1) {
        let braceCount = 0;
        let endPos = firstBrace;
        
        for (let i = firstBrace; i < content.length; i++) {
          if (content[i] === '{') braceCount++;
          if (content[i] === '}') braceCount--;
          if (braceCount === 0) {
            endPos = i + 1;
            break;
          }
        }
        
        try {
          result = JSON.parse(content.substring(firstBrace, endPos));
          console.log('✅ Parsed with brace counting');
        } catch (e) {
          console.log('Brace counting failed:', (e as Error).message);
        }
      }
    }
    
    if (!result) {
      throw new Error('Could not extract valid JSON from response');
    }

    // Validate response structure
    if (!result.primaryTechnology || !result.benchmarks || !result.insights) {
      throw new Error('Invalid response structure from AI');
    }

    console.log('Successfully analyzed benchmarks for:', technology);
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-adoption-benchmarks:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Failed to analyze adoption benchmarks'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
