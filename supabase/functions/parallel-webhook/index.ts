// deno-lint-ignore-file no-explicit-any

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-parallel-signature",
};

// HMAC-SHA256 signature verification
async function verifyHmacSignature(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const messageData = encoder.encode(payload);
    
    // Use Deno's crypto API
    const cryptoKey = await (crypto as any).subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    
    const signatureBuffer = await (crypto as any).subtle.sign("HMAC", cryptoKey, messageData);
    
    // Convert to hex string
    const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map((b: number) => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Handle signatures with or without "sha256=" prefix
    const providedSig = signature.startsWith('sha256=') 
      ? signature.slice(7).toLowerCase()
      : signature.toLowerCase();
    
    console.log(`[parallel-webhook] Expected sig: ${expectedSignature.substring(0, 16)}...`);
    console.log(`[parallel-webhook] Provided sig: ${providedSig.substring(0, 16)}...`);
    
    // Constant-time comparison to prevent timing attacks
    if (expectedSignature.length !== providedSig.length) {
      console.log(`[parallel-webhook] Signature length mismatch: expected ${expectedSignature.length}, got ${providedSig.length}`);
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < expectedSignature.length; i++) {
      result |= expectedSignature.charCodeAt(i) ^ providedSig.charCodeAt(i);
    }
    
    return result === 0;
  } catch (error) {
    console.error("[parallel-webhook] Signature verification error:", error);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Get raw body for signature verification
    const rawBody = await req.text();
    
    // Verify webhook signature if secret is configured
    const webhookSecret = Deno.env.get("PARALLEL_WEBHOOK_SECRET");
    if (webhookSecret) {
      const signature = req.headers.get("x-parallel-signature");
      if (!signature) {
        console.error("[parallel-webhook] Missing x-parallel-signature header");
        return new Response(JSON.stringify({ error: "Unauthorized: Missing signature" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      const isValid = await verifyHmacSignature(rawBody, signature, webhookSecret);
      if (!isValid) {
        console.error("[parallel-webhook] Invalid webhook signature");
        return new Response(JSON.stringify({ error: "Unauthorized: Invalid signature" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      console.log("[parallel-webhook] Signature verified successfully");
    } else {
      console.warn("[parallel-webhook] PARALLEL_WEBHOOK_SECRET not configured - signature verification skipped");
    }

    const payload = JSON.parse(rawBody) as any;
    const { run_id, status, output, error: apiError, progress } = payload;

    console.log(`[parallel-webhook] Received: run_id=${run_id}, status=${status}`);

    if (!run_id) {
      return new Response(JSON.stringify({ error: "Missing run_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if this is a research report
    const { data: research } = await supabase
      .from("research_reports")
      .select("id")
      .eq("run_id", run_id)
      .maybeSingle();

    if (research) {
      if (status === "completed") {
        await supabase
          .from("research_reports")
          .update({
            status: "complete",
            result_markdown: output?.report_markdown,
            summary_text: output?.summary,
            chart_data: output?.charts,
            raw_response: output,
            progress_percentage: 100,
            progress_stage: "complete",
            updated_at: new Date().toISOString(),
          })
          .eq("id", research.id);
        console.log(`[parallel-webhook] Research ${research.id} completed`);
      } else if (status === "failed") {
        await supabase
          .from("research_reports")
          .update({
            status: "failed",
            progress_stage: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", research.id);
        console.log(`[parallel-webhook] Research ${research.id} failed`);
      } else if (status === "running" && progress) {
        await supabase
          .from("research_reports")
          .update({
            progress_percentage: progress.percentage || 0,
            progress_stage: progress.stage || "processing",
            status: "running",
            updated_at: new Date().toISOString(),
          })
          .eq("id", research.id);
      }

      return new Response(JSON.stringify({ received: true, type: "research" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if this is a prospect list
    const { data: list } = await supabase
      .from("prospect_lists")
      .select("id")
      .eq("run_id", run_id)
      .maybeSingle();

    if (list) {
      if (status === "completed") {
        const matches = output?.matches || output?.results || [];

        // Insert all matches
        for (const match of matches) {
          await supabase.from("prospect_list_rows").insert({
            prospect_list_id: list.id,
            company_name: match.name || match.company_name,
            website: match.website,
            description: match.description,
            location: match.location,
            sector: match.sector,
            funding_round: match.funding_round,
            funding_amount: match.funding_amount,
          });
        }

        await supabase
          .from("prospect_lists")
          .update({
            status: "complete",
            result_count: matches.length,
            raw_response: output,
            updated_at: new Date().toISOString(),
          })
          .eq("id", list.id);
        console.log(`[parallel-webhook] Prospect list ${list.id} completed`);
      } else if (status === "failed") {
        await supabase
          .from("prospect_lists")
          .update({
            status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", list.id);
        console.log(`[parallel-webhook] Prospect list ${list.id} failed`);
      }

      return new Response(JSON.stringify({ received: true, type: "prospect_list" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if this is a lead enrichment job
    const { data: enrichJob } = await supabase
      .from("lead_enrichment_jobs")
      .select("id")
      .eq("run_id", run_id)
      .maybeSingle();

    if (enrichJob) {
      if (status === "completed") {
        const companies = output?.companies || [];

        const { data: rows } = await supabase
          .from("lead_enrichment_rows")
          .select("id, row_number")
          .eq("job_id", enrichJob.id)
          .order("row_number");

        let enriched = 0;
        let failed = 0;

        if (rows) {
          for (let i = 0; i < rows.length; i++) {
            const enrichmentData = companies[i] || {};

            if (enrichmentData.company_name) {
              await supabase
                .from("lead_enrichment_rows")
                .update({
                  company_name: enrichmentData.company_name,
                  website: enrichmentData.website,
                  industry: enrichmentData.industry,
                  employee_count: enrichmentData.employee_count,
                  headquarters: enrichmentData.headquarters,
                  revenue_range: enrichmentData.revenue_range,
                  description: enrichmentData.description,
                  contact_email: enrichmentData.contact_email,
                  contact_phone: enrichmentData.contact_phone,
                  linkedin_url: enrichmentData.linkedin_url,
                  founded_year: enrichmentData.founded_year,
                  enrichment_status: "enriched",
                  updated_at: new Date().toISOString(),
                })
                .eq("id", rows[i].id);
              enriched++;
            } else {
              await supabase
                .from("lead_enrichment_rows")
                .update({
                  enrichment_status: "failed",
                  enrichment_error: "No data returned",
                  updated_at: new Date().toISOString(),
                })
                .eq("id", rows[i].id);
              failed++;
            }
          }
        }

        await supabase
          .from("lead_enrichment_jobs")
          .update({
            status: "complete",
            enriched_row_count: enriched,
            failed_row_count: failed,
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", enrichJob.id);
        console.log(`[parallel-webhook] Lead enrichment job ${enrichJob.id} completed`);
      } else if (status === "failed") {
        await supabase
          .from("lead_enrichment_jobs")
          .update({
            status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", enrichJob.id);
        console.log(`[parallel-webhook] Lead enrichment job ${enrichJob.id} failed`);
      }

      return new Response(JSON.stringify({ received: true, type: "lead_enrichment" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Run ID not found in any table
    console.warn(`[parallel-webhook] Unknown run_id: ${run_id}`);
    return new Response(JSON.stringify({ received: true, type: "unknown" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-webhook]", error);
    return new Response(JSON.stringify({ error: "Webhook processing failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
