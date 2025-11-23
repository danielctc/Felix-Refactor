import { parallelGet } from "../_shared/parallel.ts";

type MonitorEvent = {
  type?: string;
  event_group_id?: string;
  output?: string;
  event_date?: string;
  source_urls?: string[];
  error?: string;
  monitor_ts?: string;
  [key: string]: unknown;
};

type MonitorItemsResponse = {
  events?: MonitorEvent[];
  data?: MonitorEvent[];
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

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { data: monitors, error: monitorError } = await supabase
      .from("topic_monitors")
      .select("id, name, category, description, run_id, last_checked_at")
      .eq("status", "active");

    if (monitorError || !monitors) {
      console.error("[parallel-topic-monitor-poller] failed to fetch monitors", monitorError);
      return new Response(JSON.stringify({ error: "Failed to fetch monitors" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = new Date().toISOString();

    for (const monitor of monitors) {
      if (!monitor.run_id) {
        console.warn(
          "[parallel-topic-monitor-poller] skipping monitor without run id",
          monitor.id,
        );
        continue;
      }

      try {
        // Fetch monitor events from Parallel API
        const items = await parallelGet(
          `/v1alpha/monitors/${monitor.run_id}/events`
        ) as MonitorItemsResponse;

        const allEvents: MonitorEvent[] = items?.events ?? [];
        // Filter for only actual events (not completion or error types)
        const events = allEvents.filter(e => e.type === "event");

        const seenUrls = new Set<string>();
        const eventBatch = [] as Array<Record<string, unknown>>;

        for (const event of events) {
          // Get the first source URL if available
          const url = Array.isArray(event.source_urls) && event.source_urls.length > 0 
            ? event.source_urls[0] 
            : null;

          if (url) {
            if (seenUrls.has(url)) continue;
            seenUrls.add(url);
          }

          eventBatch.push({
            monitor_id: monitor.id,
            title: event.output ?? "Update",
            source_url: url,
            summary: event.output ?? null,
            published_at: event.event_date ?? now,
            content: JSON.stringify(event),
          });
        }

        if (eventBatch.length > 0) {
          const { error: upsertError } = await supabase
            .from("monitor_updates")
            .upsert(eventBatch, { onConflict: "monitor_id,source_url" });

          if (upsertError) {
            console.error(
              "[parallel-topic-monitor-poller] failed to upsert monitor updates",
              { monitorId: monitor.id, error: upsertError },
            );
          }
        }

        await supabase
          .from("topic_monitors")
          .update({ last_checked_at: now })
          .eq("id", monitor.id);
      } catch (error) {
        // 404 means the monitor hasn't executed yet - this is normal for new monitors
        if (error instanceof Error && error.message?.includes('404')) {
          console.log(
            `[parallel-topic-monitor-poller] monitor ${monitor.id} (${monitor.name}) has no events yet - waiting for first execution`
          );
          continue;
        }
        console.error(
          "[parallel-topic-monitor-poller] failed to process monitor",
          { monitorId: monitor.id, error },
        );
      }
    }

    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[parallel-topic-monitor-poller] error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
