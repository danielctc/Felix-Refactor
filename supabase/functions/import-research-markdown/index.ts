import { parallelGet } from "../_shared/parallel.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  try {
    // Verify admin role
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: supabaseKey },
    });

    if (!userResponse.ok) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const user = await userResponse.json() as { id: string };

    // Check admin role
    const rolesResponse = await fetch(
      `${supabaseUrl}/rest/v1/user_roles?user_id=eq.${user.id}&role=in.(admin,superadmin)&select=role`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
        },
      }
    );

    const roles = await rolesResponse.json() as any[];
    if (!roles || roles.length === 0) {
      return new Response(
        JSON.stringify({ error: "Forbidden: Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Parse request
    const body = await req.json() as {
      title: string;
      question: string;
      category: string;
      markdown: string;
      timeFocus?: string;
      targetAudience?: string;
      isPublic?: boolean;
    };

    const { title, question, category, markdown, timeFocus, targetAudience, isPublic } = body;

    if (!title || !question || !category || !markdown) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[import-research-markdown] Processing:", title);

    // Convert to UK English with Lovable AI
    const aiPrompt = `Convert this markdown to UK English (realize→realise, color→colour, etc.) and extract chart data points as JSON:
${markdown}

Return: {"convertedMarkdown": "...", "chartDataPoints": [...], "citationCount": 0}`;

    const aiResponse = await fetch("https://api.lovable.app/v1/ai/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: aiPrompt }],
        temperature: 0.3,
      }),
    });

    let processedData = { convertedMarkdown: markdown, chartDataPoints: [], citationCount: 0 };
    if (aiResponse.ok) {
      const aiResult: any = await aiResponse.json();
      const content = aiResult.choices?.[0]?.message?.content || "";
      try {
        const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/\{[\s\S]*\}/);
        processedData = JSON.parse(jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content);
      } catch { /* use default */ }
    }

    // Store report
    const insertResponse = await fetch(
      `${supabaseUrl}/rest/v1/research_reports`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          user_id: user.id,
          title,
          question,
          report_category: category,
          time_focus: timeFocus || null,
          target_audience: targetAudience || null,
          status: "completed",
          source: "imported",
          imported_markdown: markdown,
          output_data: { markdown: processedData.convertedMarkdown, chartDataPoints: processedData.chartDataPoints, imported: true },
          is_public: isPublic || false,
          completed_at: new Date().toISOString(),
        }),
      }
    );

    if (!insertResponse.ok) {
      throw new Error("Failed to store report");
    }

    const reports = await insertResponse.json() as any[];
    const report = reports[0];

    return new Response(
      JSON.stringify({
        reportId: report.id,
        message: "Report imported successfully",
        processedLength: processedData.convertedMarkdown.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("[import-research-markdown] Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
