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
            const output = data.output || data.data || {};
            await supabase
              .from("research_reports")
              .update({
                status: "complete",
                result_markdown: output.report_markdown,
                summary_text: output.summary,
                chart_data: output.charts,
                raw_response: data,
                progress_percentage: 100,
                progress_stage: "complete",
                updated_at: new Date().toISOString(),
              })
              .eq("id", report.id);
            tasksPolled++;
          } else if (data.status === "failed") {
            await supabase
              .from("research_reports")
              .update({
                status: "failed",
                progress_stage: "failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", report.id);
            tasksPolled++;
          } else if (data.status === "running" || data.status === "queued") {
            // Update progress if available
            const updates: any = {
              last_polled_at: new Date().toISOString(),
              status: "running",
            };
            if (data.progress) {
              updates.progress_percentage = data.progress.percentage || 0;
              updates.progress_stage = data.progress.stage || "processing";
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
                raw_response: data,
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
                last_polled_at: new Date().toISOString(),
                status: "running",
              })
              .eq("id", list.id);
            tasksPolled++;
          }
        }
      } catch (error) {
        console.error(`[poller] Failed to poll list ${list.id}:`, error);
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
