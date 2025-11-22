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
    .from("users")
    .select("user_type, is_premium")
    .eq("id", user.id)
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

type ProspectMatch = {
  name?: string;
  company_name?: string;
  website?: string;
  description?: string;
  location?: string;
};

type RequestBody = {
  name: string;
  entity_type?: string;
  location?: string;
  filters?: unknown[];
  match_limit?: number;
  description: string;
  enrichment_fields?: Record<string, { type: string; description?: string }>;
};

type FindAllResponse = {
  matches?: ProspectMatch[];
  results?: ProspectMatch[];
  data?: ProspectMatch[];
};

type EnrichmentResponse = {
  output?: {
    description?: string;
    sector?: string;
    funding_round?: string;
    funding_amount?: number;
  };
  data?: {
    description?: string;
    sector?: string;
    funding_round?: string;
    funding_amount?: number;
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

    const allowed = await canUseProduct(supabase, user.userType, user.isPremium, "prospect_dataset_enriched");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { name, entity_type, location, filters, match_limit, description, enrichment_fields } = body;

    if (!name || !description) {
      return new Response(JSON.stringify({ error: "Missing name or description" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: listRow, error: listError } = await supabase
      .from("prospect_lists")
      .insert({
        user_id: user.userId,
        name,
        query_text: description,
        source_type: "findall",
        status: "queued",
        match_limit: match_limit ?? 50,
      })
      .select("id")
      .maybeSingle();

    if (listError || !listRow) {
      console.error("[parallel-prospect-list] unable to create list", listError);
      return new Response(JSON.stringify({ error: "Failed to create list" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build dynamic schema with base fields + enrichment fields
    const baseProperties: Record<string, any> = {
      name: { type: "string" },
      company_name: { type: "string" },
      website: { type: "string" },
      description: { type: "string" },
      location: { type: "string" },
      sector: { type: "string" },
      funding_round: { type: "string" },
      funding_amount: { type: "number" },
    };

    // Add custom enrichment fields from request
    if (enrichment_fields) {
      for (const [fieldName, fieldConfig] of Object.entries(enrichment_fields)) {
        baseProperties[fieldName] = {
          type: fieldConfig.type,
          description: fieldConfig.description,
        };
      }
    }

    // Start FindAll with dynamic enrichment schema
    const findAllResponse = await parallelPost("/v1beta/findall/runs", {
      objective: description,
      entity_type: entity_type ?? "companies",
      match_conditions: {
        location,
        filters: filters ?? [],
      },
      generator: "core",
      match_limit: match_limit ?? 50,
      output_schema: {
        json_schema: {
          type: "object",
          properties: baseProperties,
        },
      },
    }, { betaVersion: "findall-2025-09-15" }) as any;

    const runId = findAllResponse?.id || findAllResponse?.run_id;
    
    if (!runId) {
      console.error("[parallel-prospect-list] no run_id returned from Parallel API");
      await supabase
        .from("prospect_lists")
        .update({ status: "failed" })
        .eq("id", listRow.id);
      return new Response(JSON.stringify({ error: "Failed to start prospect search" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Store run_id and mark as running
    await supabase
      .from("prospect_lists")
      .update({
        status: "running",
        run_id: runId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", listRow.id);

    console.log(`[parallel-prospect-list] Prospect search started with run_id: ${runId}`);

    // Return immediately with 202 Accepted
    return new Response(
      JSON.stringify({
        listId: listRow.id,
        status: "running",
        runId: runId,
        message: "Prospect search started. Results will populate shortly.",
      }),
      {
        status: 202,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-prospect-list] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
