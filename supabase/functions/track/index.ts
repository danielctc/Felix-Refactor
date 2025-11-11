// @ts-nocheck
declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined; };
};

declare function createClient(url: string, key: string, options?: any): any;
type User = any;
type SupabaseClient = any;

// Zod validation types inlined to avoid import issues
type ZodType<T = any> = {
  parse(data: unknown): T;
};

const analyticsEventSchema = {
  parse(data: unknown): AnalyticsEvent {
    const obj = data as Record<string, unknown>;
    
    // Basic validation
    if (!obj || typeof obj !== 'object') throw new Error('Invalid event data');
    if (typeof obj.event !== 'string' || !obj.event || obj.event.length > 120) {
      throw new Error('Invalid event field');
    }
    
    return {
      tenant_id: obj.tenant_id as string | undefined,
      session_id: obj.session_id as string | undefined,
      event: obj.event as string,
      route: obj.route as string | undefined,
      report_slug: obj.report_slug as string | undefined,
      partner_id: obj.partner_id as string | undefined,
      vendor: obj.vendor as string | undefined,
      tech_tags: obj.tech_tags as string[] | undefined,
      meta: obj.meta as Record<string, unknown> | undefined,
    };
  }
};

interface AnalyticsEvent {
  tenant_id?: string;
  session_id?: string;
  event: string;
  route?: string;
  report_slug?: string;
  partner_id?: string;
  vendor?: string;
  tech_tags?: string[];
  meta?: Record<string, unknown>;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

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

Deno.serve(async (req: Request) => {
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
    } catch (parseError: unknown) {
      console.error("Invalid analytics payload", parseError);
      return respond(400, { error: "Invalid request payload", details: String(parseError) });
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
