import { parallelPost } from "../_shared/parallel.ts";

type MonitorEvent = {
  title?: string;
  url?: string;
  link?: string;
  snippet?: string;
  summary?: string;
  event_date?: string;
  date?: string;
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
      .select("id, name, query, frequency, monitor_run_id, last_checked_at")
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
      if (!monitor.monitor_run_id) {
        console.warn(
          "[parallel-topic-monitor-poller] skipping monitor without run id",
          monitor.id,
        );
        continue;
      }

      try {
        const items = await parallelPost("/v1/monitor/items", {
          monitor_run_id: monitor.monitor_run_id,
          since: monitor.last_checked_at ?? undefined,
        }) as MonitorItemsResponse;

        const events: MonitorEvent[] = items?.events ?? items?.data ?? [];

        const seenUrls = new Set<string>();
        const eventBatch = [] as Array<Record<string, unknown>>;

        for (const event of events) {
          const url = event.url ?? event.link ?? null;

          if (url) {
            if (seenUrls.has(url)) continue;
            seenUrls.add(url);
          }

          eventBatch.push({
            topic_monitor_id: monitor.id,
            title: event.title ?? "Update",
            url,
            snippet: event.snippet ?? event.summary ?? null,
            event_date: event.event_date ?? event.date ?? now,
            raw_data: event,
          });
        }

        if (eventBatch.length > 0) {
          const { error: upsertError } = await supabase
            .from("topic_monitor_events")
            .upsert(eventBatch, { onConflict: "topic_monitor_id,url" });

          if (upsertError) {
            console.error(
              "[parallel-topic-monitor-poller] failed to upsert topic monitor events",
              { monitorId: monitor.id, error: upsertError },
            );
          }
        }

        await supabase
          .from("topic_monitors")
          .update({ last_checked_at: now })
          .eq("id", monitor.id);
      } catch (error) {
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
