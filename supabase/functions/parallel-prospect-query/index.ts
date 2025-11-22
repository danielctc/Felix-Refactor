import { parallelPost } from "../_shared/parallel.ts";

type UserType =
  | "superadmin"
  | "admin"
  | "channel_partner"
  | "vendor"
  | "distributor"
  | "end_user";

async function buildSupabaseForRequest(req: Request) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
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
  query: string;
  category?: string;
};

type FindAllResponse = {
  id?: string;
  run_id?: string;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = await buildSupabaseForRequest(req);
    const user = await getUserAndType(supabase);

    if (!user) {
      console.error("[parallel-prospect-query] Unauthorized");
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const allowed = await canUseProduct(
      supabase,
      user.userType,
      user.isPremium,
      "prospect_dataset_enriched"
    );
    if (!allowed) {
      console.error("[parallel-prospect-query] Forbidden for user type:", user.userType);
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { query, category } = body;

    if (!query) {
      return new Response(JSON.stringify({ error: "Query is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`[parallel-prospect-query] Creating dataset for query: ${query}`);

    // Create prospect list entry
    const { data: listRow, error: listError } = await supabase
      .from("prospect_lists")
      .insert({
        user_id: user.userId,
        name: query.substring(0, 100), // Use query as name, truncated
        query_text: query,
        category: category || null,
        source_type: "query",
        status: "queued",
        match_limit: 50,
      })
      .select("id")
      .maybeSingle();

    if (listError || !listRow) {
      console.error("[parallel-prospect-query] Failed to create list:", listError);
      return new Response(JSON.stringify({ error: "Failed to create dataset" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Call Parallel API to start FindAll run
    const findAllResponse = await parallelPost(
      "/v1beta/findall/runs",
      {
        objective: query,
        entity_type: "companies",
        generator: "core",
        match_limit: 50,
        output_schema: {
          json_schema: {
            type: "object",
            properties: {
              name: { type: "string" },
              company_name: { type: "string" },
              website: { type: "string" },
              description: { type: "string" },
              location: { type: "string" },
              sector: { type: "string" },
              funding_round: { type: "string" },
              funding_amount: { type: "number" },
            },
          },
        },
      },
      { betaVersion: "findall-2025-09-15" }
    ) as FindAllResponse;

    const runId = findAllResponse?.id || findAllResponse?.run_id;

    if (!runId) {
      console.error("[parallel-prospect-query] No run_id returned from Parallel");
      await supabase
        .from("prospect_lists")
        .update({ status: "failed" })
        .eq("id", listRow.id);
      return new Response(JSON.stringify({ error: "Failed to start search" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update list with run_id
    await supabase
      .from("prospect_lists")
      .update({
        status: "running",
        run_id: runId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", listRow.id);

    console.log(`[parallel-prospect-query] Started search with run_id: ${runId}`);

    return new Response(
      JSON.stringify({
        datasetId: listRow.id,
        status: "running",
        runId: runId,
        message: "Dataset creation started",
      }),
      {
        status: 202,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-prospect-query] Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
