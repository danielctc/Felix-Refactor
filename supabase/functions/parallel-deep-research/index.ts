import { parallelPost } from "../_shared/parallel.ts";

type UserType =
  | "superadmin"
  | "admin"
  | "channel_partner"
  | "vendor"
  | "distributor"
  | "end_user";

type UserProfile = {
  user_type: UserType;
  is_premium: boolean;
};

type Product = {
  id: string;
};

type ProductAccess = {
  premium_only: boolean;
};

async function buildSupabaseForRequest(req: Request) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authHeader = req.headers.get("Authorization");
  
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: authHeader ? { Authorization: authHeader } : {} },
  });
}

async function getUserAndType(
  supabase: any
): Promise<{ userId: string; userType: UserType; isPremium: boolean } | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!user || error) return null;

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("user_type, is_premium")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) return null;

  return {
    userId: user.id,
    userType: profile.user_type as UserType,
    isPremium: !!profile.is_premium,
  };
}

async function canUseProduct(
  supabase: any,
  userType: UserType,
  isPremium: boolean,
  productKey: string
): Promise<boolean> {
  if (userType === "superadmin" || userType === "admin") {
    return true;
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("product_key", productKey)
    .maybeSingle();

  if (productError || !product) return false;

  const { data: access, error: accessError } = await supabase
    .from("product_access_roles")
    .select("premium_only")
    .eq("product_id", product.id)
    .eq("user_type", userType)
    .maybeSingle();

  if (accessError || !access) return false;

  if (access.premium_only && !isPremium) {
    return false;
  }

  return true;
}

type RequestBody = {
  title: string;
  question: string;
  report_category?: string;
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
    const { title, question, report_category, time_focus, target_audience } = body;

    if (!title || !question) {
      return new Response(JSON.stringify({ error: "Missing title or question" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const categoryContext = report_category ? `\nCategory: ${report_category}` : '';
    const prompt = `You are generating a comprehensive deep research report in UK English.${categoryContext}\n\nTitle: ${title}\nQuestion: ${question}\nTime focus: ${time_focus ?? "not specified"}\nAudience: ${target_audience ?? "general"}\n\nProvide a detailed research report with:\n- Executive summary\n- In-depth analysis with inline citations [source_name[index]][reference_number]\n- Key findings and trends\n- Data-driven insights\n- Recommendations\n\nUse markdown formatting with proper headings, bullet points, and cite all sources with numbered references at the end.`;

    const { data: reportRow, error: insertError} = await supabase
      .from("research_reports")
      .insert({
        user_id: user.userId,
        title,
        question,
        report_category: report_category || null,
        time_focus: time_focus || null,
        target_audience: target_audience || null,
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

    // Start the async task with Parallel API using text schema for markdown with citations
    const parallelResponse = await parallelPost("/v1/tasks/runs", {
      processor: "ultra",
      input: prompt,
      task_spec: {
        output_schema: {
          type: "text",
          description: "Comprehensive research report in UK English with inline citations and numbered references. Include markdown formatting, executive summary, detailed analysis, key findings, and complete reference list at the end.",
        },
      },
    }) as any;

    const runId = parallelResponse?.id || parallelResponse?.run_id;
    
    if (!runId) {
      console.error("[parallel-deep-research] no run_id returned from Parallel API");
      await supabase
        .from("research_reports")
        .update({ status: "failed" })
        .eq("id", reportRow.id);
      return new Response(JSON.stringify({ error: "Failed to start research task" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Store run_id and mark as running
    await supabase
      .from("research_reports")
      .update({
        status: "running",
        run_id: runId,
        progress_stage: "initiated",
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportRow.id);

    console.log(`[parallel-deep-research] Research started with run_id: ${runId}`);

    // Return immediately with 202 Accepted
    return new Response(
      JSON.stringify({
        reportId: reportRow.id,
        status: "running",
        runId: runId,
        message: "Deep research started. This typically takes 3-8 minutes. Check back shortly for results.",
      }),
      {
        status: 202,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-deep-research] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
