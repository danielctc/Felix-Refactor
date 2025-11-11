declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined; };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as {
      reportType: string;
      subject: string;
      focusAreas: string;
      targetAudience: string;
      additionalContext?: string;
    };
    const { reportType, subject, focusAreas, targetAudience, additionalContext } = body;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const systemPrompt = `You are an expert report template generator. Your task is to create comprehensive, well-structured report template data in JSON format.

The template should include appropriate fields based on the report type and should pre-fill sensible default values that align with the subject matter and focus areas.

Return ONLY valid JSON without any markdown formatting or explanation. The JSON should match this structure based on report type:

For "practice" type:
{
  "subject": "string",
  "focusAreas": ["array", "of", "strings"],
  "goals": "string describing objectives",
  "targetAudience": "string",
  "includePartners": boolean,
  "additionalContext": "string with context"
}

For "technology" type:
{
  "subject": "string",
  "technologyCategory": "string",
  "keyFeatures": ["array", "of", "features"],
  "useCases": "string",
  "targetAudience": "string",
  "includePartners": boolean,
  "additionalContext": "string"
}

For "vendor" type:
{
  "vendorName": "string",
  "productCategory": "string",
  "evaluationCriteria": ["array", "of", "criteria"],
  "targetAudience": "string",
  "includePartners": boolean,
  "additionalContext": "string"
}

For "comparison" type:
{
  "comparisonType": "technology or vendor",
  "subjects": ["array", "of", "items", "to", "compare"],
  "evaluationCriteria": ["array", "of", "criteria"],
  "targetAudience": "string",
  "additionalContext": "string"
}

For "agile" type:
{
  "transformationType": "agile_rollout",
  "organizationSize": "string",
  "currentState": "string",
  "targetState": "string",
  "phases": ["array", "of", "phases"],
  "includePartners": boolean,
  "additionalContext": "string"
}

Be specific and detailed. Include 3-5 relevant focus areas or evaluation criteria.`;

    const userPrompt = `Generate a ${reportType} report template for: "${subject}"

Focus Areas: ${focusAreas}
Target Audience: ${targetAudience}
${additionalContext ? `Additional Context: ${additionalContext}` : ''}

Create a comprehensive template with relevant fields pre-filled with smart defaults.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), 
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), 
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const generatedContent = data.choices?.[0]?.message?.content;
    
    if (!generatedContent) {
      throw new Error("No content generated");
    }

    // Clean and parse the JSON
    let cleanedJson = generatedContent.trim();
    // Remove markdown code blocks if present
    if (cleanedJson.startsWith("```")) {
      cleanedJson = cleanedJson.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    }
    
    const templateData = JSON.parse(cleanedJson);

    return new Response(
      JSON.stringify({ templateData }), 
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Template generation error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Failed to generate template" 
      }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
