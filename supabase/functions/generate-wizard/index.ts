import { createClient } from "@supabase/supabase-js";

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
      name: string;
      wizardType: string;
      technology?: string;
      practiceArea?: string;
      focusAreas: string;
      description: string;
    };
    const { name, wizardType, technology, practiceArea, focusAreas, description } = body;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase credentials not configured");
    }

    const systemPrompt = `You are an expert form designer. Generate a comprehensive wizard form schema in JSON format.

The schema should include:
- fields: array of form fields with proper validation
- sections: optional grouping of fields

Each field should have:
- id: unique field identifier (camelCase)
- label: user-friendly label
- type: "text" | "textarea" | "select" | "multiselect" | "checkbox" | "number" | "date"
- placeholder: helpful placeholder text
- description: optional help text
- required: boolean
- validation: optional validation rules
- options: for select/multiselect types

Return ONLY valid JSON without markdown formatting.

Example structure:
{
  "fields": [
    {
      "id": "projectName",
      "label": "Project Name",
      "type": "text",
      "placeholder": "Enter project name",
      "required": true,
      "validation": { "minLength": 3, "maxLength": 100 }
    },
    {
      "id": "technologies",
      "label": "Technologies",
      "type": "multiselect",
      "placeholder": "Select technologies",
      "required": true,
      "options": ["React", "Node.js", "PostgreSQL", "Docker"]
    }
  ],
  "sections": [
    {
      "id": "basic",
      "title": "Basic Information",
      "fields": ["projectName"]
    }
  ]
}`;

    const userPrompt = `Create a ${wizardType} report wizard form for: ${technology || practiceArea}

Focus Areas: ${focusAreas}
Description: ${description}

Generate a comprehensive form with 6-10 relevant fields that would help gather information for creating this type of report. Include appropriate field types, validation, and helpful descriptions.`;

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
    if (cleanedJson.startsWith("```")) {
      cleanedJson = cleanedJson.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    }
    
    const formSchema = JSON.parse(cleanedJson);

    // Generate system prompt for the report builder
    const systemPromptText = `You are an expert ${wizardType} report analyst specializing in ${technology || practiceArea}.

When generating reports, focus on:
${focusAreas}

${description}

Provide comprehensive, actionable insights with specific recommendations. Include relevant data, examples, and best practices.`;

    // Save to database
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    
    const { data: wizardData, error: dbError } = await supabase
      .from("custom_wizards")
      .insert({
        name,
        slug,
        description,
        wizard_type: wizardType,
        practice_area: practiceArea || null,
        technology: technology || null,
        form_schema: formSchema,
        system_prompt: systemPromptText,
        is_active: true,
        is_published: false,
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      throw new Error("Failed to save wizard: " + dbError.message);
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        wizard: wizardData
      }), 
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Wizard generation error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Failed to generate wizard" 
      }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
