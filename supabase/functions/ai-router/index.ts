// @ts-ignore Cannot resolve HTTPS imports during build
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ModelRoute {
  model: 'gpt-5' | 'gpt-5-mini' | 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'sonar-pro';
  purpose: string;
  costMultiplier: number;
  provider: 'openai' | 'google' | 'perplexity';
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as { section: string; detailLevel: string; wordCount: number; reportType?: string };
    const { section, detailLevel, wordCount, reportType } = body;
    
    const route = determineOptimalModel(section, detailLevel, wordCount, reportType);
    
    console.log(`AI Router: ${section} -> ${route.model} (${route.purpose})`);

    return new Response(
      JSON.stringify(route),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in ai-router:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function determineOptimalModel(
  section: string,
  detailLevel: string,
  wordCount: number,
  reportType?: string
): ModelRoute {
  const sectionLower = section.toLowerCase();
  
  // Use GPT-5 for executive summaries and critical analysis
  if (sectionLower.includes('executive') || 
      sectionLower.includes('recommendation') || 
      sectionLower.includes('strategic')) {
    return { 
      model: 'gpt-5', 
      provider: 'openai',
      purpose: 'High-stakes reasoning and strategic analysis', 
      costMultiplier: 1.5 
    };
  }
  
  // Use Perplexity Sonar Pro for research-heavy sections
  if (sectionLower.includes('market') || 
      sectionLower.includes('trend') || 
      sectionLower.includes('competitive') ||
      sectionLower.includes('industry')) {
    return { 
      model: 'sonar-pro', 
      provider: 'perplexity',
      purpose: 'Research synthesis and market intelligence', 
      costMultiplier: 1.0 
    };
  }
  
  // Use Gemini 2.5 Pro for chart-heavy and data visualization sections
  if (sectionLower.includes('pricing') || 
      sectionLower.includes('comparison') || 
      sectionLower.includes('benchmark') ||
      sectionLower.includes('metric')) {
    return { 
      model: 'gemini-2.5-pro', 
      provider: 'google',
      purpose: 'Data visualization and structured analysis', 
      costMultiplier: 1.2 
    };
  }
  
  // Use Gemini 2.5 Flash for comprehensive/bulk content
  if (detailLevel === 'comprehensive' && wordCount > 2000) {
    return { 
      model: 'gemini-2.5-flash', 
      provider: 'google',
      purpose: 'High-volume content generation', 
      costMultiplier: 0.8 
    };
  }
  
  // Use GPT-5 Mini for technical deep-dives (balanced quality/cost)
  if (sectionLower.includes('technical') || 
      sectionLower.includes('architecture') || 
      sectionLower.includes('implementation')) {
    return { 
      model: 'gpt-5-mini', 
      provider: 'openai',
      purpose: 'Technical analysis and implementation details', 
      costMultiplier: 1.0 
    };
  }
  
  // Default to Gemini Flash for standard content
  return { 
    model: 'gemini-2.5-flash', 
    provider: 'google',
    purpose: 'Standard content generation', 
    costMultiplier: 0.8 
  };
}

// Helper to get cost estimate
export function estimateRoutingCost(
  sections: Array<{ name: string; wordCount: number }>,
  detailLevel: string
): number {
  const baseCost = 0.45; // Base cost per report
  const totalMultiplier = sections.reduce((sum, section) => {
    const route = determineOptimalModel(section.name, detailLevel, section.wordCount);
    return sum + route.costMultiplier;
  }, 0);
  
  return baseCost * (totalMultiplier / sections.length);
}
