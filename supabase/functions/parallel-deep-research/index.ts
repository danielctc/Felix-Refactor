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

async function buildSupabaseClient() {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase configuration");
  }
  
  return createClient(supabaseUrl, serviceRoleKey);
}

async function getUserAndType(
  supabase: any,
  token: string
): Promise<{ userId: string; userType: UserType; isPremium: boolean } | null> {
  // Authenticate with token (already validated by Supabase via verify_jwt)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    console.error("[getUserAndType] Auth error:", authError);
    return null;
  }

  // Check if user has admin or superadmin role
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .in("role", ["admin", "superadmin"]);

  const isAdmin = roles && roles.length > 0;

  // Query user profile
  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("user_type, is_premium")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    console.error("[getUserAndType] Profile error:", profileError);
    return null;
  }

  // If user has admin/superadmin role, use that as their userType
  // Otherwise use the user_type from their profile
  const userType = isAdmin ? "admin" : profile.user_type;

  // Admins automatically get premium
  const isPremium = isAdmin || !!profile.is_premium;

  return {
    userId: user.id,
    userType: userType as UserType,
    isPremium,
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

async function getReferenceSources(supabase: any): Promise<string[]> {
  try {
    const { data: sources, error } = await supabase
      .from("reference_sources")
      .select("name, domain, description")
      .eq("is_active", true)
      .eq("auto_include", true)
      .order("priority", { ascending: false })
      .limit(5);

    if (error) {
      console.warn("[getReferenceSources] Error:", error);
      return [];
    }

    return sources?.map((s: any) => 
      `${s.name} (https://${s.domain}) - ${s.description || 'Preferred source'}`
    ) || [];
  } catch (err) {
    console.error("[getReferenceSources] Exception:", err);
    return [];
  }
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
    console.log(`[parallel-deep-research] Request received`);
    
    // Check for authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[parallel-deep-research] Missing or invalid authorization header");
      return new Response(JSON.stringify({ error: "Unauthorized: Missing authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase client with service role key
    const supabase = await buildSupabaseClient();
    
    // Extract token and authenticate
    const token = authHeader.replace("Bearer ", "");
    const user = await getUserAndType(supabase, token);
    
    console.log(`[parallel-deep-research] User authenticated: ${!!user}, type: ${user?.userType}`);

    if (!user) {
      console.error("[parallel-deep-research] Authentication failed");
      return new Response(JSON.stringify({ error: "Unauthorized: Invalid token" }), {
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

    // Fetch reference sources
    const referenceSources = await getReferenceSources(supabase);
    const sourcesContext = referenceSources.length > 0
      ? `\n\nPREFERRED SOURCES (must be cited if relevant):\n${referenceSources.join('\n')}\n`
      : '';

    const categoryContext = report_category ? `\nCategory: ${report_category}` : '';
    const prompt = `You are generating a comprehensive deep research report in UK English.${categoryContext}${sourcesContext}

Title: ${title}
Question: ${question}
Time focus: ${time_focus ?? "not specified"}
Audience: ${target_audience ?? "general"}

IMPORTANT: Always check and cite preferred sources listed above when they contain relevant information. Include www.comparethecloud.net in your research.

Provide a detailed research report with:
- Executive summary
- In-depth analysis with inline citations [source_name[index]][reference_number]
- Key findings and trends with citations from preferred sources
- Data-driven insights
- Recommendations

Use markdown formatting with proper headings, bullet points, and cite all sources with numbered references at the end. Prioritize citations from preferred sources.`;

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
        source: "parallel",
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
