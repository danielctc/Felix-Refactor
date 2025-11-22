import { parallelPost } from "../_shared/parallel.ts";
import {
  buildSupabaseForRequest,
  canUseProduct,
  getUserAndType,
} from "../_shared/permissions.ts";

type RequestBody = {
  name: string;
  query: string;
  frequency: string;
};

type MonitorRunResponse = {
  id?: string;
  monitor_run_id?: string;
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

    const allowed = await canUseProduct(supabase, user.userType, user.isPremium, "topic_monitor");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as RequestBody;
    const { name, query, frequency } = body;

    if (!name || !query || !frequency) {
      return new Response(JSON.stringify({ error: "Missing name, query, or frequency" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const monitorRun = await parallelPost("/v1/monitor/runs", {
      name,
      query,
      frequency,
    }) as MonitorRunResponse;

    const { data: monitor, error: monitorError } = await supabase
      .from("topic_monitors")
      .insert({
        user_id: user.userId,
        name,
        query,
        frequency,
        status: "active",
        monitor_run_id: monitorRun?.id ?? monitorRun?.monitor_run_id ?? null,
      })
      .select("id")
      .maybeSingle();

    if (monitorError || !monitor) {
      console.error("[parallel-topic-monitor-create] insert error", monitorError);
      return new Response(JSON.stringify({ error: "Failed to create monitor" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ monitorId: monitor.id }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-topic-monitor-create] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
