import { parallelPost } from "../_shared/parallel.ts";
import {
  buildSupabaseForRequest,
  canUseProduct,
  getUserAndType,
} from "../_shared/permissions.ts";

type LeadInput = {
  company_name?: string;
  website?: string;
};

type RequestBody = {
  name: string;
  leads: LeadInput[];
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

    const allowed = await canUseProduct(supabase, user.userType, user.isPremium, "lead_enrichment");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { name, leads } = body;

    if (!name || !Array.isArray(leads)) {
      return new Response(JSON.stringify({ error: "Missing name or leads" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: listRow, error: listError } = await supabase
      .from("prospect_lists")
      .insert({
        user_id: user.userId,
        name,
        query_text: `upload: ${name}`,
        source_type: "upload",
        status: "running",
      })
      .select("id")
      .maybeSingle();

    if (listError || !listRow) {
      console.error("[parallel-lead-enrichment-upload] list create error", listError);
      return new Response(JSON.stringify({ error: "Failed to save list" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let processed = 0;

    for (const lead of leads as LeadInput[]) {
      const { data: row, error: insertRowError } = await supabase
        .from("prospect_list_rows")
        .insert({
          prospect_list_id: listRow.id,
          company_name: lead.company_name ?? null,
          website: lead.website ?? null,
        })
        .select("id, company_name, website")
        .maybeSingle();

      if (insertRowError || !row) {
        console.error("[parallel-lead-enrichment-upload] row insert error", insertRowError);
        continue;
      }

      const enrichment = await parallelPost("/v1/tasks/runs", {
        processor: "lite",
        input: `Provide a concise UK English description, sector, funding round and funding amount for ${row.company_name ?? "this company"}. Website: ${row.website ?? "unknown"}.`,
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

      processed += 1;
    }

    await supabase
      .from("prospect_lists")
      .update({
        status: "complete",
        result_count: processed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", listRow.id);

    return new Response(JSON.stringify({ listId: listRow.id, status: "complete" }), {
      status: 200,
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
