import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

type EmailSummaryRequest = {
  slug: string;
  to: string | string[];
  tenant_id?: string;
  subject?: string;
  sender?: string;
};

type StructuredSummary = {
  kpis: string[];
  insights: string[];
  actions: string[];
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(
  payload: Record<string, unknown>,
  init: ResponseInit = {}
): Response {
  const headers = new Headers({
    ...corsHeaders,
    "Content-Type": "application/json",
  });

  if (init.headers) {
    new Headers(init.headers).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  return new Response(JSON.stringify(payload), {
    ...init,
    headers,
  });
}

const DEFAULT_PLACEHOLDER = "No data provided";

function flattenC1Content(c1Response: unknown): string {
  if (!c1Response || typeof c1Response !== "object") {
    return "";
  }

  const response = c1Response as Record<string, unknown>;
  const choices = Array.isArray(response.choices) ? response.choices : [];
  const firstChoice = choices[0] as Record<string, unknown> | undefined;
  const message = firstChoice?.message as Record<string, unknown> | undefined;
  const content = (message?.content ?? firstChoice?.content) as unknown;

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "text" in item) {
          return String((item as Record<string, unknown>).text ?? "");
        }
        if (item && typeof item === "object" && "content" in item) {
          return String((item as Record<string, unknown>).content ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }

  if (typeof content === "object" && content) {
    try {
      return JSON.stringify(content);
    } catch (_) {
      return "";
    }
  }

  try {
    return JSON.stringify(c1Response);
  } catch (_) {
    return "";
  }
}

function parseStructuredSummary(raw: string): StructuredSummary {
  const summary: StructuredSummary = {
    kpis: [],
    insights: [],
    actions: [],
  };

  if (!raw) {
    return summary;
  }

  const trimmed = raw.trim();

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object") {
      const candidate = parsed as Record<string, unknown>;

      const extract = (key: string) => {
        const value = candidate[key];
        if (Array.isArray(value)) {
          return value.map((item) => String(item)).filter(Boolean);
        }
        if (typeof value === "string") {
          return value
            .split(/\n|\r/)
            .map((line) => line.trim())
            .filter(Boolean);
        }
        return [];
      };

      summary.kpis = extract("kpis");
      summary.insights = extract("insights");
      summary.actions = extract("actions");
    }
  } catch (_) {
    // Fallback to parsing plain text blocks
    const lines = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    let current: keyof StructuredSummary | null = null;

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (lower.includes("kpi")) {
        current = "kpis";
        continue;
      }
      if (lower.includes("insight")) {
        current = "insights";
        continue;
      }
      if (lower.includes("action")) {
        current = "actions";
        continue;
      }

      if (current) {
        const cleaned = line.replace(/^[-*•\d.]+\s*/, "").trim();
        if (cleaned) {
          summary[current].push(cleaned);
        }
      }
    }
  }

  summary.kpis = summary.kpis.slice(0, 3);
  summary.insights = summary.insights.slice(0, 3);
  summary.actions = summary.actions.slice(0, 3);

  return summary;
}

function ensureFilled(items: string[]): string[] {
  if (items.length === 0) {
    return [DEFAULT_PLACEHOLDER];
  }
  return items;
}

function buildHtmlEmail(title: string, content: StructuredSummary): string {
  const renderList = (heading: string, items: string[]) => `
    <section style="margin-bottom: 24px;">
      <h2 style="font-size: 18px; margin-bottom: 12px;">${heading}</h2>
      <ol style="padding-left: 20px; margin: 0;">
        ${items
          .map(
            (item) =>
              `<li style="margin-bottom: 8px; line-height: 1.5;">${item}</li>`
          )
          .join("")}
      </ol>
    </section>
  `;

  return `
    <div style="font-family: Arial, sans-serif; color: #1f2933;">
      <h1 style="font-size: 22px;">${title}</h1>
      <p style="margin-bottom: 24px; color: #475569;">
        Here's your latest report summary with key metrics, insights, and recommended actions.
      </p>
      ${renderList("Key KPIs", ensureFilled(content.kpis))}
      ${renderList("Top Insights", ensureFilled(content.insights))}
      ${renderList("Recommended Actions", ensureFilled(content.actions))}
      <p style="margin-top: 24px; color: #64748b; font-size: 13px;">
        Generated automatically by Canvas Lens.
      </p>
    </div>
  `;
}

function buildTextEmail(title: string, content: StructuredSummary): string {
  const renderSection = (heading: string, items: string[]) => {
    const list = ensureFilled(items)
      .map((item, index) => `${index + 1}. ${item}`)
      .join("\n");
    return `${heading}\n${list}`;
  };

  return [
    title,
    "",
    renderSection("Key KPIs", content.kpis),
    "",
    renderSection("Top Insights", content.insights),
    "",
    renderSection("Recommended Actions", content.actions),
    "",
    "Generated automatically by Canvas Lens.",
  ].join("\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseUser.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const requestBody: EmailSummaryRequest = await req.json();
    const { slug, to, tenant_id, subject, sender } = requestBody;

    if (!slug) {
      throw new Error("Missing slug in request body");
    }

    if (!to || (Array.isArray(to) && to.length === 0)) {
      throw new Error("Recipient email address is required");
    }

    const userTenantId =
      (user.user_metadata?.tenant_id as string | undefined) ??
      (user.app_metadata?.tenant_id as string | undefined) ??
      null;

    const requestedTenantId = tenant_id ?? null;
    if (requestedTenantId && userTenantId && requestedTenantId !== userTenantId) {
      return new Response(
        JSON.stringify({ error: "Forbidden: tenant mismatch" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const tenantId = requestedTenantId ?? userTenantId;
    if (!tenantId) {
      return new Response(
        JSON.stringify({ error: "Tenant context required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY environment variable not configured");
    }

    const fromEmail = sender ?? Deno.env.get("RESEND_FROM_EMAIL") ?? "reports@canvaslens.ai";

    const { data: dashboard, error: dashboardError } = await supabaseAdmin
      .from("dashboard")
      .select("slug, subject, c1_response, tenant_id")
      .eq("slug", slug)
      .maybeSingle();

    if (dashboardError) {
      throw dashboardError;
    }

    if (!dashboard) {
      throw new Error(`Dashboard with slug ${slug} not found`);
    }

    if (dashboard.tenant_id && dashboard.tenant_id !== tenantId) {
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const rawContent = flattenC1Content(dashboard.c1_response);
    const structured = parseStructuredSummary(rawContent);

    const emailSubject = subject ?? dashboard.subject ?? `Report Summary: ${slug}`;
    const html = buildHtmlEmail(emailSubject, structured);
    const text = buildTextEmail(emailSubject, structured);

    const toList = Array.isArray(to) ? to : [to];

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: toList,
        subject: emailSubject,
        html,
        text,
      }),
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      throw new Error(`Resend API error: ${emailResponse.status} ${errorText}`);
    }

    const emailData = await emailResponse.json();

    await supabase.from("analytics_event").insert({
      tenant_id: tenantId,
      event: "email_summary_sent",
      report_slug: slug,
      meta: {
        to: toList,
        email_id: emailData?.id ?? null,
      },
    });

    return jsonResponse({
      slug,
      emailId: emailData?.id ?? null,
      subject: emailSubject,
    });
  } catch (error) {
    console.error("Error in email-summary function:", error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
});
