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

    // Create monitor record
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

    // Note: Parallel Monitor API would be set up here with webhooks
    // For now, we'll rely on polling to check for updates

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
