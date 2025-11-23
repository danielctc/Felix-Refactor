import { parallelPost } from "../_shared/parallel.ts";

async function buildSupabaseForRequest(req: Request) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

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
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (!user || authError) {
      return new Response(JSON.stringify({ error: "Unauthorised" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as any;
    const { name, category, description, keywords, domains, check_frequency_hours = 24 } = body;

    if (!name || !category) {
      return new Response(JSON.stringify({ error: "Missing name or category" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user is an admin or superadmin
    const { data: userRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .in("role", ["admin", "superadmin"]);
    
    const isAdmin = userRoles && userRoles.length > 0;
    
    console.log(`[parallel-monitor-create] User ${user.id} is admin: ${isAdmin}`);

    // Create monitor record first
    const { data: monitorRow, error: insertError } = await supabase
      .from("topic_monitors")
      .insert({
        user_id: user.id,
        name,
        category,
        description: description || null,
        keywords: keywords || [],
        domains: domains || [],
        check_frequency_hours,
        status: "active",
        is_global: isAdmin, // Admin monitors are visible to all users
      })
      .select("id")
      .single();

    if (insertError || !monitorRow) {
      console.error("[parallel-monitor-create] insert error", insertError);
      return new Response(JSON.stringify({ error: "Failed to create monitor" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Register monitor with Parallel API
    try {
      // Transform to Parallel Monitor API format
      const query = description 
        ? `${name} in ${category}: ${description}`
        : `${name} in ${category}`;
      
      // Convert check_frequency_hours to cadence
      const cadence = check_frequency_hours <= 1 ? 'hourly' 
                    : check_frequency_hours <= 24 ? 'daily' 
                    : 'weekly';

      const monitorPayload = {
        query,
        cadence,
      };

      console.log(`[parallel-monitor-create] Registering monitor with Parallel API:`, monitorPayload);
      
      const parallelResponse = await parallelPost("/v1alpha/monitors", monitorPayload) as any;
      
      console.log(`[parallel-monitor-create] Parallel API response:`, parallelResponse);
      
      // Update monitor with monitor_id from Parallel
      const monitorId = parallelResponse.monitor_id;
      
      if (monitorId) {
        const { error: updateError } = await supabase
          .from("topic_monitors")
          .update({ run_id: monitorId })
          .eq("id", monitorRow.id);
          
        if (updateError) {
          console.error("[parallel-monitor-create] Failed to update run_id:", updateError);
        } else {
          console.log(`[parallel-monitor-create] Monitor ${monitorRow.id} registered with monitor_id: ${monitorId}`);
        }
      } else {
        console.warn("[parallel-monitor-create] No monitor_id in Parallel response");
      }
    } catch (apiError) {
      console.error("[parallel-monitor-create] Parallel API error:", apiError);
      // Don't fail the whole request - monitor is created in DB, just without run_id
    }

    console.log(`[parallel-monitor-create] Monitor created: ${monitorRow.id}`);

    return new Response(
      JSON.stringify({
        monitorId: monitorRow.id,
        status: "active",
        message: "Monitor created successfully. Updates will be checked automatically.",
      }),
      {
        status: 201,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-monitor-create] error", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
