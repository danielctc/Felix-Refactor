// @ts-nocheck
/// <reference types="../types/deno-env.d.ts" />
/// <reference types="../types/deno-remote-modules.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STALE_DAYS = 180;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Missing Supabase service configuration" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.replace("Bearer ", "");

    // Verify the user exists
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid token" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Verify admin role
    const { data: roles, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    if (roleError || !roles?.some(r => r.role === "admin")) {
      return new Response(
        JSON.stringify({ error: "Forbidden: Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
    const staleThreshold = new Date();
    staleThreshold.setDate(staleThreshold.getDate() - STALE_DAYS);

    const { data: stalePartners, error: fetchError } = await supabase
      .from("partners")
      .select("id, manual_veto_required")
      .or(`last_active_at.is.null,last_active_at.lte.${staleThreshold.toISOString().slice(0, 10)}`)
      .eq("hidden", false);

    if (fetchError) {
      throw fetchError;
    }

    const processed: string[] = [];

    for (const partner of stalePartners ?? []) {
      const { error: updateError } = await supabase
        .from("partners")
        .update({
          hidden: true,
          hidden_reason: "stale",
          manual_veto_required: true,
        })
        .eq("id", partner.id);

      if (updateError) {
        console.error("Failed to hide partner", partner.id, updateError);
        continue;
      }

      const { error: queueError } = await supabase
        .from("partner_veto_queue")
        .upsert(
          {
            partner_id: partner.id,
            status: "pending",
          },
          { onConflict: "partner_id" }
        );

      if (queueError) {
        console.error("Failed to queue manual veto", partner.id, queueError);
        continue;
      }

      processed.push(partner.id);
    }

    return new Response(
      JSON.stringify({
        processed,
        count: processed.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in partner-health function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
