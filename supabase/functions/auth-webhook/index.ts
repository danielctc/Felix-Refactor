import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

type AuthWebhookPayload = {
  type?: string;
  event?: string;
  record?: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
    raw_user_meta_data?: Record<string, unknown>;
  };
  user?: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
    raw_user_meta_data?: Record<string, unknown>;
  };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ProfileMetadata = {
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  job_title?: string | null;
  [key: string]: unknown;
};

function extractUser(payload: AuthWebhookPayload) {
  if (payload.record?.id) {
    return {
      id: payload.record.id,
      email: payload.record.email ?? null,
      metadata: (payload.record.user_metadata ?? payload.record.raw_user_meta_data ?? {}) as ProfileMetadata,
    };
  }

  if (payload.user?.id) {
    return {
      id: payload.user.id,
      email: payload.user.email ?? null,
      metadata: (payload.user.user_metadata ?? payload.user.raw_user_meta_data ?? {}) as ProfileMetadata,
    };
  }

  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const secret = Deno.env.get("SUPABASE_AUTH_WEBHOOK_SECRET");
    if (!secret) {
      console.error("Missing SUPABASE_AUTH_WEBHOOK_SECRET environment variable");
      return new Response(JSON.stringify({ error: "Service misconfigured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (token !== secret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = (await req.json()) as AuthWebhookPayload;
    const eventType = payload.type?.toLowerCase() ?? payload.event?.toLowerCase();

    if (eventType && !["user_created", "signup", "insert"].includes(eventType)) {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const user = extractUser(payload);

    if (!user?.id) {
      return new Response(JSON.stringify({ error: "Missing user information" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const metadata = user.metadata ?? {};

    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email ?? "",
        first_name: typeof metadata.first_name === "string" ? metadata.first_name : null,
        last_name: typeof metadata.last_name === "string" ? metadata.last_name : null,
        company_name: typeof metadata.company_name === "string" ? metadata.company_name : null,
        job_title: typeof metadata.job_title === "string" ? metadata.job_title : null,
        status: "pending",
      },
      { onConflict: "id" }
    );

    if (error) {
      console.error("Failed to upsert profile", error);
      throw error;
    }

    const DEFAULT_SEARCH_CREDITS = 100;

    const { error: refreshCreditsError } = await supabase.rpc(
      "refresh_user_search_credits",
      {
        p_user_id: user.id,
        p_default: DEFAULT_SEARCH_CREDITS,
      }
    );

    if (refreshCreditsError) {
      console.error("Failed to refresh search credits for new user", refreshCreditsError);
      throw refreshCreditsError;
    }

    const { error: roleError } = await supabase
      .from("user_roles")
      .upsert(
        {
          user_id: user.id,
          role: "member",
        },
        { onConflict: "user_id,role", ignoreDuplicates: true }
      );

    if (roleError) {
      console.error("Failed to ensure default user role", roleError);
      throw roleError;
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Auth webhook error", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
