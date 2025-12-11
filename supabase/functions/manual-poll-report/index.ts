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
    const body = await req.json() as { reportId?: string };
    const { reportId } = body;
    
    if (!reportId) {
      return new Response(JSON.stringify({ error: "reportId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get the report
    const { data: report, error: fetchError } = await supabase
      .from("research_reports")
      .select("id, run_id, status")
      .eq("id", reportId)
      .single();

    if (fetchError || !report) {
      return new Response(JSON.stringify({ error: "Report not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!report.run_id) {
      return new Response(JSON.stringify({ error: "Report has no run_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`[manual-poll] Polling report ${report.id} with run_id ${report.run_id}`);

    // Poll Parallel API
    const result = await fetch(
      `https://api.parallel.ai/v1/tasks/runs/${report.run_id}/result`,
      {
        headers: { "x-api-key": apiKey },
      }
    );

    if (!result.ok) {
      const errorText = await result.text();
      console.error(`[manual-poll] Parallel API error:`, errorText);
      return new Response(JSON.stringify({ 
        error: "Failed to fetch from Parallel API",
        details: errorText 
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await result.json() as any;
    const status = data.run?.status || data.status;
    console.log(`[manual-poll] Parallel API status:`, status);

    // Update based on status
    if (status === "completed") {
      console.log(`[manual-poll] Report completed, storing output`);
      const { error: updateError } = await supabase
        .from("research_reports")
        .update({
          status: "completed",
          output_data: data,
          progress_stage: "completed",
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", report.id);
      
      if (updateError) {
        console.error(`[manual-poll] Failed to update:`, updateError);
        return new Response(JSON.stringify({ error: "Database update failed", details: updateError }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Process charts asynchronously with service role key (don't wait for it)
      console.log(`[manual-poll] Triggering chart processing for report ${report.id}`);
      fetch(`${supabaseUrl}/functions/v1/process-report-charts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reportId: report.id }),
      }).then((res) => {
        console.log(`[manual-poll] Chart processing initiated, status: ${res.status}`);
      }).catch((err) => {
        console.error(`[manual-poll] Chart processing failed:`, err);
      });

      return new Response(JSON.stringify({ 
        success: true, 
        status: "completed",
        message: "Report updated successfully"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else if (status === "failed") {
      await supabase
        .from("research_reports")
        .update({
          status: "failed",
          progress_stage: "failed",
          error_message: data.error || "Task failed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", report.id);

      return new Response(JSON.stringify({ 
        success: true, 
        status: "failed",
        message: "Report marked as failed" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else {
      // Still running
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

      return new Response(JSON.stringify({ 
        success: true, 
        status: status,
        progress: data.progress || data.run?.metadata,
        message: "Report still processing"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (error) {
    console.error("[manual-poll]", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: "Manual poll failed",
      details: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
