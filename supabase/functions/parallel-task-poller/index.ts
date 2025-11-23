const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  const apiKey = Deno.env.get("PARALLEL_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "PARALLEL_API_KEY not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    let tasksPolled = 0;

    // Poll research reports
    const { data: pendingResearch } = await supabase
      .from("research_reports")
      .select("id, run_id")
      .in("status", ["queued", "running"])
      .not("run_id", "is", null)
      .limit(20);

    for (const report of pendingResearch || []) {
      try {
        const result = await fetch(
          `https://api.parallel.ai/v1/tasks/runs/${report.run_id}/result`,
          {
            headers: { "x-api-key": apiKey },
          }
        );

        if (result.ok) {
          const data = await result.json() as any;

          if (data.status === "completed") {
            console.log(`[poller] Report ${report.id} completed, storing output`);
            const { error: updateError } = await supabase
              .from("research_reports")
              .update({
                status: "complete",
                output_data: data,
                progress_stage: "complete",
                completed_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq("id", report.id);
            
            if (updateError) {
              console.error(`[poller] Failed to update report ${report.id}:`, updateError);
            } else {
              tasksPolled++;
            }
          } else if (data.status === "failed") {
            console.log(`[poller] Report ${report.id} failed`);
            await supabase
              .from("research_reports")
              .update({
                status: "failed",
                progress_stage: "failed",
                error_message: data.error || "Task failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", report.id);
            tasksPolled++;
          } else if (data.status === "running" || data.status === "queued") {
            const updates: any = {
              status: "running",
              updated_at: new Date().toISOString(),
            };
            if (data.progress?.stage) {
              updates.progress_stage = data.progress.stage;
            }
            await supabase
              .from("research_reports")
              .update(updates)
              .eq("id", report.id);
            tasksPolled++;
          }
        }
      } catch (error) {
        console.error(`[poller] Failed to poll report ${report.id}:`, error);
      }
    }

    // Poll prospect lists
    const { data: pendingLists } = await supabase
      .from("prospect_lists")
      .select("id, run_id")
      .in("status", ["queued", "running"])
      .not("run_id", "is", null)
      .limit(20);

    for (const list of pendingLists || []) {
      try {
        const result = await fetch(
          `https://api.parallel.ai/v1/findall/runs/${list.run_id}/result`,
          {
            headers: {
              "x-api-key": apiKey,
              "parallel-beta": "findall-2025-09-15",
            },
          }
        );

        if (result.ok) {
          const data = await result.json() as any;

          if (data.status === "completed") {
            const matches = data.matches || data.results || [];

            // Insert all matches into prospect_results
            for (let i = 0; i < matches.length; i++) {
              const match = matches[i];
              await supabase.from("prospect_results").insert({
                list_id: list.id,
                row_number: i + 1,
                name: match.name,
                company_name: match.company_name || match.name,
                website: match.website,
                description: match.description,
                location: match.location,
                sector: match.sector,
                funding_round: match.funding_round,
                funding_amount: match.funding_amount,
                enriched_data: match,
              });
            }

            await supabase
              .from("prospect_lists")
              .update({
                status: "complete",
                result_count: matches.length,
                updated_at: new Date().toISOString(),
              })
              .eq("id", list.id);
            tasksPolled++;
          } else if (data.status === "failed") {
            await supabase
              .from("prospect_lists")
              .update({
                status: "failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", list.id);
            tasksPolled++;
          } else {
            await supabase
              .from("prospect_lists")
              .update({
                status: "running",
                updated_at: new Date().toISOString(),
              })
              .eq("id", list.id);
            tasksPolled++;
          }
        }
      } catch (error) {
        console.error(`[poller] Failed to poll list ${list.id}:`, error);
      }
    }

    // Poll lead enrichment jobs
    const { data: pendingJobs } = await supabase
      .from("lead_enrichment_jobs")
      .select("id, run_id")
      .in("status", ["queued", "processing"])
      .not("run_id", "is", null)
      .limit(20);

    for (const job of pendingJobs || []) {
      try {
        const result = await fetch(
          `https://api.parallel.ai/v1/tasks/runs/${job.run_id}/result`,
          {
            headers: { "x-api-key": apiKey },
          }
        );

        if (result.ok) {
          const data = await result.json() as any;

          if (data.status === "completed") {
            const companies = data.output?.companies || [];

            // Fetch all rows for this job
            const { data: rows } = await supabase
              .from("lead_enrichment_rows")
              .select("id, row_number")
              .eq("job_id", job.id)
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
              .eq("id", job.id);
            tasksPolled++;
          } else if (data.status === "failed") {
            await supabase
              .from("lead_enrichment_jobs")
              .update({
                status: "failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", job.id);
            tasksPolled++;
          } else {
            await supabase
              .from("lead_enrichment_jobs")
              .update({
                status: "processing",
                updated_at: new Date().toISOString(),
              })
              .eq("id", job.id);
            tasksPolled++;
          }
        }
      } catch (error) {
        console.error(`[poller] Failed to poll job ${job.id}:`, error);
      }
    }

    return new Response(
      JSON.stringify({ success: true, tasksPolled }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-task-poller]", error);
    return new Response(JSON.stringify({ error: "Poller failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
