// @ts-nocheck
/// <reference types="../types/deno-env.d.ts" />
/// <reference types="../types/deno-remote-modules.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2.39.3";

import { DEFAULT_CONTROL_FRAME, generateSampleReport, type PromptRecord } from "../_shared/sample-report.ts";
import { redactObject } from "../_shared/redaction.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

interface RunSamplePayload {
  prompt_id?: string;
}

interface AuthContext {
  user: User;
  admin: SupabaseClient;
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function authenticate(req: Request): Promise<AuthContext | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return jsonResponse(401, { error: "Missing or invalid authorization header" });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error("Supabase configuration missing");
    return jsonResponse(500, { error: "Server configuration error" });
  }

  const accessToken = authHeader.replace("Bearer ", "").trim();
  if (!accessToken) {
    return jsonResponse(401, { error: "Missing bearer token" });
  }

  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false },
  });

  const {
    data: { user },
    error,
  } = await userClient.auth.getUser(accessToken);

  if (error || !user) {
    console.error("Authentication failed", error);
    return jsonResponse(401, { error: "Unauthorized" });
  }

  const { data: roles, error: rolesError } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (rolesError) {
    console.error("Failed to fetch user roles", rolesError);
    return jsonResponse(500, { error: "Unable to validate permissions" });
  }

  const isAdmin = roles?.some((row) => row.role === "admin");
  if (!isAdmin) {
    return jsonResponse(403, { error: "Admin access required" });
  }

  return { user, admin: adminClient };
}

async function parsePayload(req: Request): Promise<RunSamplePayload | Response> {
  try {
    const rawBody = await req.text();
    if (!rawBody) {
      return {};
    }

    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    if (payload && typeof payload === "object" && "prompt_id" in payload) {
      const { prompt_id } = payload;
      if (prompt_id !== undefined && typeof prompt_id !== "string") {
        return jsonResponse(400, { error: "prompt_id must be a string" });
      }
    }

    return payload as RunSamplePayload;
  } catch (error) {
    console.error("Invalid JSON payload", error);
    return jsonResponse(400, { error: "Invalid JSON body" });
  }
}

async function resolvePrompt(
  admin: SupabaseClient,
  payload: RunSamplePayload,
): Promise<PromptRecord | Response> {
  const baseQuery = admin
    .from("prompt")
    .select("id, content, version, scope, type, sha256, prompt_key, name, is_active")
    .order("created_at", { ascending: false });

  let query;
  if (payload.prompt_id) {
    query = baseQuery.eq("id", payload.prompt_id).limit(1);
  } else {
    query = baseQuery.eq("is_active", true).limit(1);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error("Failed to load prompt", error);
    return jsonResponse(500, { error: "Unable to load prompt" });
  }

  if (!data) {
    const status = payload.prompt_id ? 404 : 404;
    const message = payload.prompt_id ? "Prompt not found" : "No active prompt configured";
    return jsonResponse(status, { error: message });
  }

  if (!data.is_active && !payload.prompt_id) {
    return jsonResponse(400, { error: "Selected prompt is not active" });
  }

  return {
    id: data.id,
    content: data.content,
    version: data.version,
    scope: data.scope,
    type: data.type,
    sha256: data.sha256,
    prompt_key: data.prompt_key,
    name: data.name,
  } satisfies PromptRecord;
}

async function resolveControlFrame(admin: SupabaseClient) {
  try {
    const { data, error } = await admin
      .from("control_frame_templates")
      .select("id, name, description, content, version, is_active")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn("control_frame_templates query failed, using default", error.message ?? error);
      return DEFAULT_CONTROL_FRAME;
    }

    if (!data) {
      return DEFAULT_CONTROL_FRAME;
    }

    // Parse the content field (stored as text/JSON)
    let parsedContent: Record<string, unknown>;
    try {
      parsedContent = typeof data.content === "string" 
        ? JSON.parse(data.content)
        : (data.content as Record<string, unknown> ?? {});
    } catch (parseError) {
      console.warn("Failed to parse control frame template content, using default", parseError);
      return DEFAULT_CONTROL_FRAME;
    }

    // Validate the parsed content has required structure
    if (!parsedContent.subject || typeof parsedContent.subject !== "object") {
      console.warn("Control frame template missing valid subject, using default");
      return DEFAULT_CONTROL_FRAME;
    }

    const subject = parsedContent.subject as Record<string, unknown>;

    return {
      id: data.id,
      name: data.name ?? DEFAULT_CONTROL_FRAME.name,
      description: data.description ?? DEFAULT_CONTROL_FRAME.description,
      persona: (parsedContent.persona as string) ?? DEFAULT_CONTROL_FRAME.persona,
      subject: {
        title: (subject.title as string) ?? DEFAULT_CONTROL_FRAME.subject.title,
        slug: (subject.slug as string) ?? DEFAULT_CONTROL_FRAME.subject.slug,
        report_type: (subject.report_type as string) ?? DEFAULT_CONTROL_FRAME.subject.report_type,
        timeframe: (subject.timeframe as string) ?? DEFAULT_CONTROL_FRAME.subject.timeframe,
        comparison_set: (subject.comparison_set as string[]) ?? DEFAULT_CONTROL_FRAME.subject.comparison_set,
      },
      guardrails: Array.isArray(parsedContent.guardrails) 
        ? parsedContent.guardrails 
        : DEFAULT_CONTROL_FRAME.guardrails,
      tools: Array.isArray(parsedContent.tools) 
        ? parsedContent.tools 
        : DEFAULT_CONTROL_FRAME.tools,
    };
  } catch (error) {
    console.warn("Unable to resolve control frame template, falling back to default", error);
    return DEFAULT_CONTROL_FRAME;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authResult = await authenticate(req);
  if (authResult instanceof Response) {
    return authResult;
  }

  const payload = await parsePayload(req);
  if (payload instanceof Response) {
    return payload;
  }

  const prompt = await resolvePrompt(authResult.admin, payload);
  if (prompt instanceof Response) {
    return prompt;
  }

  const controlFrame = await resolveControlFrame(authResult.admin);

  const sample = generateSampleReport({ prompt, controlFrame });
  const redacted = redactObject(sample);

  return jsonResponse(200, {
    prompt: redacted.prompt,
    control_frame: redacted.control_frame,
    run: redacted.run,
  });
});
