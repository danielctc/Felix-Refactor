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
    const { name, entity_type, location, filters, match_limit, description } = body;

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

    const findAllResponse = await parallelPost("/v1beta/findall/runs", {
      objective: description,
      entity_type: entity_type ?? "companies",
      match_conditions: {
        location,
        filters: filters ?? [],
      },
      generator: "core",
      match_limit: match_limit ?? 50,
    }) as FindAllResponse;

    const matches: ProspectMatch[] =
      findAllResponse?.matches ?? findAllResponse?.results ?? findAllResponse?.data ?? [];

    for (const match of matches) {
      const { data: row, error: insertRowError } = await supabase
        .from("prospect_list_rows")
        .insert({
          prospect_list_id: listRow.id,
          company_name: match.name ?? match.company_name ?? null,
          website: match.website ?? null,
          description: match.description ?? null,
          location: match.location ?? null,
        })
        .select("id, company_name, website")
        .maybeSingle();

      if (insertRowError || !row) {
        console.error("[parallel-prospect-list] row insert error", insertRowError);
        continue;
      }

      const enrichment = await parallelPost("/v1/tasks/runs", {
        processor: "lite",
        input: `Provide a short UK English description, sector, funding round and funding amount for ${row.company_name ?? "this company"}. Website: ${row.website ?? "unknown"}.`,
        task_spec: {
          output_schema: {
            json_schema: {
              type: "object",
              properties: {
                description: { type: "string" },
                sector: { type: "string" },
                funding_round: { type: "string" },
                funding_amount: { type: "number" },
              },
            },
          },
        },
      }) as EnrichmentResponse;

      const enriched = enrichment?.output ?? enrichment?.data ?? {};

      await supabase
        .from("prospect_list_rows")
        .update({
          description: enriched.description ?? null,
          sector: enriched.sector ?? null,
          funding_round: enriched.funding_round ?? null,
          funding_amount: enriched.funding_amount ?? null,
          extra_data: enrichment,
        })
        .eq("id", row.id);
    }

    await supabase
      .from("prospect_lists")
      .update({
        status: "complete",
        result_count: matches.length,
        raw_response: findAllResponse,
        updated_at: new Date().toISOString(),
      })
      .eq("id", listRow.id);

    return new Response(JSON.stringify({ listId: listRow.id, status: "complete" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-prospect-list] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
