import { parallelPost } from "../_shared/parallel.ts";

type UserType =
  | "superadmin"
  | "admin"
  | "channel_partner"
  | "vendor"
  | "distributor"
  | "end_user";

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
  const userType = isAdmin ? "admin" : profile.user_type;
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
    console.log("[parallel-prospect-query] Request received");
    
    // Check for authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("[parallel-prospect-query] Missing or invalid authorization header");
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
    
    console.log(`[parallel-prospect-query] User authenticated: ${!!user}, type: ${user?.userType}, premium: ${user?.isPremium}`);

    if (!user) {
      console.error("[parallel-prospect-query] Authentication failed");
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

    // Step 1: Call Parallel Ingest API to convert query to structured schema
    const ingestResponse = await parallelPost(
      "/v1beta/findall/ingest",
      { objective: query },
      { betaVersion: "findall-2025-09-15" }
    ) as any;

    console.log(`[parallel-prospect-query] Ingest response:`, JSON.stringify(ingestResponse));

    let { entity_type, match_conditions } = ingestResponse;

    // Fallback: if ingest didn't generate match conditions, create a generic one
    if (!match_conditions || match_conditions.length === 0) {
      console.log("[parallel-prospect-query] No match conditions from ingest, using generic condition");
      match_conditions = [
        {
          name: "query_match",
          description: query
        }
      ];
    }

    if (!entity_type) {
      entity_type = "companies";
    }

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

    // Step 2: Call Parallel API to start FindAll run with the structured schema
    const findAllResponse = await parallelPost(
      "/v1beta/findall/runs",
      {
        objective: query,
        entity_type,
        match_conditions,
        generator: "core",
        match_limit: 50,
      },
      { betaVersion: "findall-2025-09-15" }
    ) as any;

    const runId = findAllResponse?.findall_id;

    if (!runId) {
      console.error("[parallel-prospect-query] No findall_id returned from Parallel");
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
