import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_CONCURRENT = 3;
const MAX_RETRIES = 2;

interface QueueEntry {
  id: string;
  slug: string;
  user_id: string;
  request_body: any;
  priority: number;
  retry_count: number;
  created_at: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing Supabase configuration");
    return new Response(
      JSON.stringify({ error: "Server configuration error" }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    console.log("[ProcessQueue] Starting queue processing cycle...");

    // Check current concurrent processing count
    const { count: processingCount, error: countError } = await adminSupabase
      .from('report_generation_queue')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'processing');

    if (countError) {
      console.error("[ProcessQueue] Error checking processing count:", countError);
      throw countError;
    }

    console.log(`[ProcessQueue] Currently processing: ${processingCount ?? 0}/${MAX_CONCURRENT}`);

    // If we're at capacity, don't process more
    if ((processingCount ?? 0) >= MAX_CONCURRENT) {
      console.log("[ProcessQueue] At capacity, skipping this cycle");
      return new Response(
        JSON.stringify({ 
          message: "At capacity",
          processing: processingCount ?? 0,
          max: MAX_CONCURRENT
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Pick next item(s) from queue
    const slotsAvailable = MAX_CONCURRENT - (processingCount ?? 0);
    console.log(`[ProcessQueue] ${slotsAvailable} slots available`);

    const { data: queueEntries, error: fetchError } = await adminSupabase
      .from('report_generation_queue')
      .select('*')
      .eq('status', 'queued')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(slotsAvailable);

    if (fetchError) {
      console.error("[ProcessQueue] Error fetching queue entries:", fetchError);
      throw fetchError;
    }

    if (!queueEntries || queueEntries.length === 0) {
      console.log("[ProcessQueue] No items in queue");
      return new Response(
        JSON.stringify({ message: "Queue empty" }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[ProcessQueue] Processing ${queueEntries.length} items`);

    // Process each entry in background
    const processPromises = queueEntries.map(async (entry: QueueEntry) => {
      const startTime = Date.now();
      console.log(`[ProcessQueue] Starting processing for queue item ${entry.id}, slug: ${entry.slug}`);

      try {
        // Mark as processing
        await adminSupabase
          .from('report_generation_queue')
          .update({ 
            status: 'processing', 
            started_at: new Date().toISOString() 
          })
          .eq('id', entry.id);

        // Call the build function with user_id and slug for service role auth
        const buildResponse = await adminSupabase.functions.invoke('build', {
          body: {
            ...entry.request_body,
            slug: entry.slug, // Pass slug from queue entry
            user_id: entry.user_id, // Pass user_id for service role auth
            _queue_id: entry.id, // Pass queue ID for tracking
            _skip_queue: true // Tell build function to process directly
          }
        });

        const processingTime = Math.floor((Date.now() - startTime) / 1000);

        if (buildResponse.error) {
          console.error(`[ProcessQueue] Build failed for ${entry.slug}:`, buildResponse.error);
          
          // Check if we should retry
          if (entry.retry_count < MAX_RETRIES) {
            console.log(`[ProcessQueue] Retrying ${entry.slug} (attempt ${entry.retry_count + 1}/${MAX_RETRIES})`);
            await adminSupabase
              .from('report_generation_queue')
              .update({ 
                status: 'queued',
                retry_count: entry.retry_count + 1,
                error_message: buildResponse.error.message || 'Unknown error'
              })
              .eq('id', entry.id);
          } else {
            console.log(`[ProcessQueue] Max retries reached for ${entry.slug}, marking as failed`);
            await adminSupabase
              .from('report_generation_queue')
              .update({ 
                status: 'failed',
                completed_at: new Date().toISOString(),
                processing_time_seconds: processingTime,
                error_message: buildResponse.error.message || 'Unknown error'
              })
              .eq('id', entry.id);
          }
        } else {
          console.log(`[ProcessQueue] Build completed successfully for ${entry.slug}`);
          await adminSupabase
            .from('report_generation_queue')
            .update({ 
              status: 'completed',
              completed_at: new Date().toISOString(),
              processing_time_seconds: processingTime
            })
            .eq('id', entry.id);
        }
      } catch (error) {
        console.error(`[ProcessQueue] Error processing queue item ${entry.id}:`, error);
        const processingTime = Math.floor((Date.now() - startTime) / 1000);
        
        // Mark as failed
        await adminSupabase
          .from('report_generation_queue')
          .update({ 
            status: 'failed',
            completed_at: new Date().toISOString(),
            processing_time_seconds: processingTime,
            error_message: error instanceof Error ? error.message : 'Unknown error'
          })
          .eq('id', entry.id);
      }
    });

    // Use waitUntil for background processing
    // @ts-ignore: EdgeRuntime types
    if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) {
      // @ts-ignore: EdgeRuntime types
      EdgeRuntime.waitUntil(Promise.all(processPromises));
    } else {
      // Fallback for local testing
      await Promise.all(processPromises);
    }

    return new Response(
      JSON.stringify({ 
        message: "Processing started",
        count: queueEntries.length
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("[ProcessQueue] Fatal error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
