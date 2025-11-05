// @ts-nocheck
/// <reference types="../types/deno-env.d.ts" />
/// <reference types="../types/deno-remote-modules.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import type { infer as ZodInfer } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const analyticsEventSchema = z.object({
  tenant_id: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  event: z.string().min(1).max(120),
  route: z.string().min(1).max(256).optional(),
  report_slug: z.string().min(1).max(128).optional(),
  partner_id: z.string().uuid().optional(),
  vendor: z.string().min(1).max(120).optional(),
  tech_tags: z.array(z.string().min(1).max(64)).max(32).optional(),
  meta: z.record(z.unknown()).optional(),
});

type AnalyticsEvent = ZodInfer<typeof analyticsEventSchema>;

type AuthResult =
  | { success: false; response: Response }
  | { success: true; user: User; supabaseAdminClient: SupabaseClient };

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function authenticateRequest(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { success: false, response: respond(401, { error: "Missing or invalid authorization header" }) };
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Supabase environment variables are not configured");
    return { success: false, response: respond(500, { error: "Server configuration error" }) };
  }

  const accessToken = authHeader.replace("Bearer ", "").trim();
  if (!accessToken) {
    return { success: false, response: respond(401, { error: "Missing bearer token" }) };
  }

  const supabaseAdminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const {
    data: { user },
    error,
  } = await supabaseAdminClient.auth.getUser(accessToken);

  if (error || !user) {
    console.error("Authentication failed", error);
    return { success: false, response: respond(401, { error: "Unauthorized" }) };
  }

  return { success: true, user, supabaseAdminClient };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed" });
  }

  const authResult = await authenticateRequest(req);
  if (!authResult.success) {
    return authResult.response;
  }

  const { user, supabaseAdminClient } = authResult;

  try {
    let parsedEvent: AnalyticsEvent;

    try {
      const body = await req.json();
      parsedEvent = analyticsEventSchema.parse(body);
    } catch (parseError) {
      console.error("Invalid analytics payload", parseError);
      if (parseError instanceof z.ZodError) {
        return respond(400, { error: "Invalid request payload", details: parseError.errors });
      }

      return respond(400, { error: "Invalid JSON body" });
    }

    const supabase = supabaseAdminClient;

    const validatedEvent = {
      tenant_id: parsedEvent.tenant_id ?? null,
      user_id: user.id,
      session_id: parsedEvent.session_id ?? null,
      event: parsedEvent.event,
      route: parsedEvent.route ?? null,
      report_slug: parsedEvent.report_slug ?? null,
      partner_id: parsedEvent.partner_id ?? null,
      vendor: parsedEvent.vendor ?? null,
      tech_tags: parsedEvent.tech_tags ?? null,
      meta: parsedEvent.meta ?? {},
    };

    const { error } = await supabase.from("analytics_event").insert(validatedEvent);

    if (error) throw error;

    return respond(200, { success: true });
  } catch (error) {
    console.error("Error in track function:", error);
    return respond(500, { error: error instanceof Error ? error.message : "Unknown error" });
  }
});
