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

type LeadInput = {
  company_name?: string;
  website?: string;
  notes?: string;
  [key: string]: any;
};

type RequestBody = {
  name: string;
  leads: LeadInput[];
  mapping?: {
    company_name?: string;
    website?: string;
    notes?: string;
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

    const allowed = await canUseProduct(supabase, user.userType, user.isPremium, "lead_enrichment");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { name, leads, mapping = {} } = body;

    if (!name || !Array.isArray(leads) || leads.length === 0) {
      return new Response(JSON.stringify({ error: "Missing name or leads" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create lead enrichment job
    const { data: job, error: jobError } = await supabase
      .from("lead_enrichment_jobs")
      .insert({
        user_id: user.userId,
        name,
        status: "queued",
        uploaded_file_name: name,
        uploaded_row_count: leads.length,
        mapping_config: mapping,
      })
      .select("id")
      .maybeSingle();

    if (jobError || !job) {
      console.error("[parallel-lead-enrichment-upload] job create error", jobError);
      return new Response(JSON.stringify({ error: "Failed to create job" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Insert all rows
    const rowsToInsert = leads.map((lead, index) => ({
      job_id: job.id,
      row_number: index + 1,
      original_data: lead,
      company_name: lead.company_name || null,
      website: lead.website || null,
      enrichment_status: "pending",
    }));

    const { error: rowsError } = await supabase
      .from("lead_enrichment_rows")
      .insert(rowsToInsert);

    if (rowsError) {
      console.error("[parallel-lead-enrichment-upload] rows insert error", rowsError);
      return new Response(JSON.stringify({ error: "Failed to insert rows" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prepare batch enrichment request
    const enrichmentInput = leads.map(lead => ({
      company_name: lead.company_name || "",
      website: lead.website || "",
    }));

    // Call Parallel Task API for batch enrichment
    const parallelResponse = await parallelPost("/v1/tasks/runs", {
      processor: "core",
      input: `Enrich these ${leads.length} companies with comprehensive business information including industry, employee count, headquarters location, revenue range, description, contact details, LinkedIn URL, and founding year.`,
      task_spec: {
        input_data: enrichmentInput,
        output_schema: {
          json_schema: {
            type: "object",
            properties: {
              companies: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    company_name: { type: "string" },
                    website: { type: "string" },
                    industry: { type: "string" },
                    employee_count: { type: "string" },
                    headquarters: { type: "string" },
                    revenue_range: { type: "string" },
                    description: { type: "string" },
                    contact_email: { type: "string" },
                    contact_phone: { type: "string" },
                    linkedin_url: { type: "string" },
                    founded_year: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    }) as any;

    const runId = parallelResponse?.id || parallelResponse?.run_id;

    if (!runId) {
      console.error("[parallel-lead-enrichment-upload] No run_id from Parallel", parallelResponse);
      await supabase
        .from("lead_enrichment_jobs")
        .update({ status: "failed" })
        .eq("id", job.id);
      return new Response(JSON.stringify({ error: "Failed to start enrichment" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update job with run_id and status
    await supabase
      .from("lead_enrichment_jobs")
      .update({
        run_id: runId,
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", job.id);

    console.log(`[parallel-lead-enrichment-upload] Job ${job.id} created with run_id ${runId}`);

    return new Response(JSON.stringify({ jobId: job.id, status: "processing" }), {
      status: 202,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-lead-enrichment-upload] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
