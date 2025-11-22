import { parallelPost } from "../_shared/parallel.ts";
import {
  buildSupabaseForRequest,
  canUseProduct,
  getUserAndType,
} from "../_shared/permissions.ts";

type RequestBody = {
  title: string;
  question: string;
  time_focus?: string;
  target_audience?: string;
};

type ParallelTaskResponse = {
  output?: {
    report_markdown?: string;
    summary?: string;
    charts?: Array<{
      title: string;
      type: string;
      labels: string[];
      values: number[];
    }>;
  };
  data?: {
    report_markdown?: string;
    reportMarkdown?: string;
    summary?: string;
    charts?: Array<unknown>;
  };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = await buildSupabaseForRequest(req);
    const user = await getUserAndType(supabase);

    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorised" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const allowed = await canUseProduct(supabase, user.userType, user.isPremium, "deep_research");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { title, question, time_focus, target_audience } = body;

    if (!title || !question) {
      return new Response(JSON.stringify({ error: "Missing title or question" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You are generating a deep research report in UK English.\n\nTitle: ${title}\nQuestion: ${question}\nTime focus: ${time_focus ?? "not specified"}\nAudience: ${target_audience ?? "general"}\n\nProvide a detailed report using markdown headings, concise bullet points, a short summary, and chart-friendly data when citing numbers.`;

    const { data: reportRow, error: insertError } = await supabase
      .from("research_reports")
      .insert({
        user_id: user.userId,
        title,
        question,
        status: "queued",
        processor: "ultra",
      })
      .select("id")
      .maybeSingle();

    if (insertError || !reportRow) {
      console.error("[parallel-deep-research] insert error", insertError);
      return new Response(JSON.stringify({ error: "Failed to queue report" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parallelResponse = await parallelPost("/v1/tasks/runs", {
      processor: "ultra",
      input: prompt,
      task_spec: {
        output_schema: {
          json_schema: {
            type: "object",
            properties: {
              report_markdown: { type: "string" },
              summary: { type: "string" },
              charts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    type: { type: "string" },
                    labels: { type: "array", items: { type: "string" } },
                    values: { type: "array", items: { type: "number" } },
                  },
                  required: ["title", "type", "labels", "values"],
                },
              },
            },
            required: ["report_markdown", "summary"],
          },
        },
      },
    }) as ParallelTaskResponse;

    const output = parallelResponse?.output ?? parallelResponse?.data ?? {};

    await supabase
      .from("research_reports")
      .update({
        status: "complete",
        result_markdown: output?.report_markdown ?? null,
        summary_text: output?.summary ?? null,
        chart_data: output?.charts ?? null,
        raw_response: parallelResponse,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportRow.id);

    return new Response(JSON.stringify({ reportId: reportRow.id, status: "complete" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-deep-research] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
