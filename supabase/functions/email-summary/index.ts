// Use Deno global types to avoid https:// import issues in dev environment
declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined; };
};

declare function createClient(url: string, key: string, options?: any): any;

type EmailSummaryTrigger =
  | "manual"
  | "first_build"
  | "refresh"
  | "weekly"
  | "major_change"
  | "test";

type EmailSummaryRequest = {
  slug: string;
  to: string | string[];
  tenant_id?: string;
  subject?: string;
  sender?: string;
  preference_user_id?: string;
  trigger?: EmailSummaryTrigger;
  respect_preferences?: boolean;
};

type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

type ResendEmailResponse = {
  id?: string;
  [key: string]: unknown;
};

type EmailScheduleDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

type EmailPreferences = {
  sendOnFirstBuild: boolean;
  sendOnRefresh: boolean;
  sendOnWeekly: boolean;
  sendOnMajorChange: boolean;
  weeklyDay: EmailScheduleDay;
  sendTime: string;
  timezone: string;
  subjectTemplate: string;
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

const EMAIL_DAYS = new Set<EmailScheduleDay>([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

const DEFAULT_EMAIL_PREFERENCES: EmailPreferences = {
  sendOnFirstBuild: true,
  sendOnRefresh: true,
  sendOnWeekly: false,
  sendOnMajorChange: true,
  weeklyDay: "monday",
  sendTime: "09:00",
  timezone: "UTC",
  subjectTemplate: "[Report] {{title}} — {{date}}",
};

const TRIGGER_KEYS: Record<EmailSummaryTrigger, keyof EmailPreferences | null> = {
  manual: null,
  test: null,
  first_build: "sendOnFirstBuild",
  refresh: "sendOnRefresh",
  weekly: "sendOnWeekly",
  major_change: "sendOnMajorChange",
};

function isEmailSummaryTrigger(value: unknown): value is EmailSummaryTrigger {
  return value === "manual"
    || value === "first_build"
    || value === "refresh"
    || value === "weekly"
    || value === "major_change"
    || value === "test";
}

function coerceTrigger(value: unknown): EmailSummaryTrigger {
  if (
    value === "first_build" ||
    value === "refresh" ||
    value === "weekly" ||
    value === "major_change" ||
    value === "test"
  ) {
    return value;
  }

  return "manual";
}

function parseAndValidateEmailRequest(raw: unknown): ValidationResult<EmailSummaryRequest> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request body" };
  }

  const candidate = raw as Record<string, unknown>;
  const slugRaw = candidate.slug;

  if (typeof slugRaw !== "string" || slugRaw.trim().length === 0) {
    return { ok: false, error: "Missing slug in request body" };
  }

  const toRaw = candidate.to;
  let to: string | string[] | null = null;

  if (typeof toRaw === "string") {
    const trimmed = toRaw.trim();
    if (trimmed.length === 0) {
      return { ok: false, error: "Recipient email address is required" };
    }
    to = trimmed;
  } else if (Array.isArray(toRaw)) {
    const recipients = toRaw
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter((value) => value.length > 0);

    if (recipients.length === 0) {
      return { ok: false, error: "Recipient email address is required" };
    }

    to = recipients;
  }

  if (!to) {
    return { ok: false, error: "Recipient email address is required" };
  }

  const payload: EmailSummaryRequest = {
    slug: slugRaw.trim(),
    to,
  };

  const tenantIdRaw = candidate.tenant_id;
  if (typeof tenantIdRaw === "string" && tenantIdRaw.trim().length > 0) {
    payload.tenant_id = tenantIdRaw.trim();
  }

  const subjectRaw = candidate.subject;
  if (typeof subjectRaw === "string" && subjectRaw.trim().length > 0) {
    payload.subject = subjectRaw.trim();
  }

  const senderRaw = candidate.sender;
  if (typeof senderRaw === "string" && senderRaw.trim().length > 0) {
    payload.sender = senderRaw.trim();
  }

  const preferenceUserIdRaw = candidate.preference_user_id;
  if (typeof preferenceUserIdRaw === "string" && preferenceUserIdRaw.trim().length > 0) {
    payload.preference_user_id = preferenceUserIdRaw.trim();
  }

  const triggerRaw = candidate.trigger;
  if (
    triggerRaw === "manual" ||
    triggerRaw === "first_build" ||
    triggerRaw === "refresh" ||
    triggerRaw === "weekly" ||
    triggerRaw === "major_change" ||
    triggerRaw === "test"
  ) {
    payload.trigger = triggerRaw;
  }

  if (typeof candidate.respect_preferences === "boolean") {
    payload.respect_preferences = candidate.respect_preferences;
  }

  return { ok: true, value: payload };
}

function parseEmailPreferences(value: unknown): EmailPreferences {
  const preferences: EmailPreferences = { ...DEFAULT_EMAIL_PREFERENCES };

  if (!value || typeof value !== "object") {
    return preferences;
  }

  const candidate = value as Record<string, unknown>;

  const ensureBoolean = (key: keyof EmailPreferences, fallback: boolean) => {
    const raw = candidate[key as string];
    return typeof raw === "boolean" ? raw : fallback;
  };

  const ensureDay = (fallback: EmailScheduleDay) => {
    const raw = candidate.weeklyDay;
    return EMAIL_DAYS.has(raw as EmailScheduleDay) ? (raw as EmailScheduleDay) : fallback;
  };

  const ensureTime = (fallback: string) => {
    const raw = candidate.sendTime;
    return typeof raw === "string" && /^\d{2}:\d{2}$/.test(raw) ? raw : fallback;
  };

  const ensureString = (key: keyof EmailPreferences, fallback: string) => {
    const raw = candidate[key as string];
    return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : fallback;
  };

  return {
    sendOnFirstBuild: ensureBoolean("sendOnFirstBuild", preferences.sendOnFirstBuild),
    sendOnRefresh: ensureBoolean("sendOnRefresh", preferences.sendOnRefresh),
    sendOnWeekly: ensureBoolean("sendOnWeekly", preferences.sendOnWeekly),
    sendOnMajorChange: ensureBoolean("sendOnMajorChange", preferences.sendOnMajorChange),
    weeklyDay: ensureDay(preferences.weeklyDay),
    sendTime: ensureTime(preferences.sendTime),
    timezone: ensureString("timezone", preferences.timezone),
    subjectTemplate: ensureString("subjectTemplate", preferences.subjectTemplate),
  };
}

function parseEmailSummaryRequest(payload: unknown): EmailSummaryRequest {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid request payload");
  }

  const candidate = payload as Record<string, unknown>;
  const slug = typeof candidate.slug === "string" ? candidate.slug.trim() : "";

  if (!slug) {
    throw new Error("Missing slug in request body");
  }

  const rawTo = candidate.to;

  let to: string | string[];
  if (typeof rawTo === "string") {
    const trimmed = rawTo.trim();
    if (!trimmed) {
      throw new Error("Recipient email address is required");
    }
    to = trimmed;
  } else if (Array.isArray(rawTo)) {
    const recipients = rawTo
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim());

    if (recipients.length === 0) {
      throw new Error("Recipient email address is required");
    }

    to = recipients;
  } else {
    throw new Error("Recipient email address is required");
  }

  const request: EmailSummaryRequest = { slug, to };

  if (typeof candidate.tenant_id === "string" && candidate.tenant_id.trim().length > 0) {
    request.tenant_id = candidate.tenant_id.trim();
  }

  if (typeof candidate.subject === "string" && candidate.subject.trim().length > 0) {
    request.subject = candidate.subject.trim();
  }

  if (typeof candidate.sender === "string" && candidate.sender.trim().length > 0) {
    request.sender = candidate.sender.trim();
  }

  if (typeof candidate.preference_user_id === "string" && candidate.preference_user_id.trim().length > 0) {
    request.preference_user_id = candidate.preference_user_id.trim();
  }

  if (isEmailSummaryTrigger(candidate.trigger)) {
    request.trigger = candidate.trigger;
  }

  if (typeof candidate.respect_preferences === "boolean") {
    request.respect_preferences = candidate.respect_preferences;
  }

  return request;
}

function isTriggerAllowed(preferences: EmailPreferences, trigger: EmailSummaryTrigger): boolean {
  const key = TRIGGER_KEYS[trigger];
  if (!key) return true;
  return Boolean(preferences[key]);
}

type DashboardMetadata = {
  title: string | null;
  asOf: string | null;
};

function extractDashboardMetadata(raw: unknown): DashboardMetadata {
  const fallback: DashboardMetadata = { title: null, asOf: null };
  if (!raw) return fallback;

  let payload: Record<string, unknown> | null = null;

  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        payload = parsed as Record<string, unknown>;
      }
    } catch (_error) {
      return fallback;
    }
  } else if (typeof raw === "object") {
    payload = raw as Record<string, unknown>;
  }

  if (!payload) return fallback;

  const titleCandidate = payload.title;
  const asOfCandidate = payload.as_of;

  const title =
    typeof titleCandidate === "string" && titleCandidate.trim().length > 0
      ? titleCandidate.trim()
      : null;
  const asOf =
    typeof asOfCandidate === "string" && asOfCandidate.trim().length > 0
      ? asOfCandidate.trim()
      : null;

  return { title, asOf };
}

function formatDateWithTimezone(date: Date, timezone: string): string {
  const fallbackDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const safeTimezone = timezone && typeof timezone === "string" && timezone.trim().length > 0
    ? timezone.trim()
    : DEFAULT_EMAIL_PREFERENCES.timezone;

  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: safeTimezone,
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(fallbackDate);
  } catch (_error) {
    return new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(fallbackDate);
  }
}

function resolveSubjectTemplate(
  template: string,
  slug: string,
  metadata: DashboardMetadata,
  fallbackSubject: string | null,
  timezone: string,
): string {
  const trimmedTemplate = template.trim().length > 0
    ? template.trim()
    : DEFAULT_EMAIL_PREFERENCES.subjectTemplate;

  const title =
    metadata.title && metadata.title.trim().length > 0
      ? metadata.title.trim()
      : fallbackSubject && fallbackSubject.trim().length > 0
        ? fallbackSubject.trim()
        : slug;

  const asOfDate = metadata.asOf ? new Date(metadata.asOf) : new Date();
  const formattedDate = formatDateWithTimezone(asOfDate, timezone);

  const replacements: Record<string, string> = {
    "{{title}}": title,
    "{{date}}": formattedDate,
    "{{slug}}": slug,
  };

  let subject = trimmedTemplate;
  for (const [token, value] of Object.entries(replacements)) {
    subject = subject.split(token).join(value);
  }

  return subject;
}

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
        Generated automatically by Felix.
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
    "Generated automatically by Felix.",
  ].join("\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      throw new Error("Supabase environment variables are not fully configured");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Missing Authorization header" }, { status: 401 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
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
      return jsonResponse({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: roles, error: rolesError } = await supabaseUser
      .from("user_roles")
      .select("role");

    if (rolesError) {
      throw rolesError;
    }

    const hasAdminRole = roles?.some(({ role }: any) => role === "admin") ?? false;
    if (!hasAdminRole) {
      return jsonResponse({ error: "Insufficient permissions" }, { status: 403 });
    }

    let rawRequestBody: unknown;
    try {
      rawRequestBody = await req.json();
    } catch (error) {
      console.error("Failed to parse request body for email-summary:", error);
      return jsonResponse({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsedRequest = parseAndValidateEmailRequest(rawRequestBody);

    if (!parsedRequest.ok) {
      return jsonResponse({ error: parsedRequest.error }, { status: 400 });
    }

    const requestBody = parsedRequest.value;
    const {
      slug,
      to,
      tenant_id,
      subject,
      sender,
      preference_user_id,
      respect_preferences,
    } = requestBody;
    const trigger = coerceTrigger(requestBody.trigger);

    const userTenantId =
      (user.user_metadata?.tenant_id as string | undefined) ??
      (user.app_metadata?.tenant_id as string | undefined) ??
      null;

    const requestedTenantId = tenant_id ?? null;
    if (requestedTenantId && userTenantId && requestedTenantId !== userTenantId) {
      return jsonResponse({ error: "Forbidden: tenant mismatch" }, { status: 403 });
    }

    let tenantId = requestedTenantId ?? userTenantId ?? null;

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY environment variable not configured");
    }

    const fromEmail = sender ?? Deno.env.get("RESEND_FROM_EMAIL") ?? "reports@canvaslens.ai";

    const targetPreferenceUserId =
      typeof preference_user_id === "string" && preference_user_id.trim().length > 0
        ? preference_user_id.trim()
        : user.id;

    let emailPreferences = { ...DEFAULT_EMAIL_PREFERENCES };

    if (targetPreferenceUserId) {
      const { data: preferenceRow, error: preferenceError } = await supabaseAdmin
        .from("user_profiles")
        .select("email_preferences")
        .eq("user_id", targetPreferenceUserId)
        .maybeSingle();

      if (preferenceError) {
        throw preferenceError;
      }

      emailPreferences = parseEmailPreferences(preferenceRow?.email_preferences ?? null);
    }

    const { data: dashboard, error: dashboardError } = await supabaseAdmin
      .from("dashboard")
      .select("slug, c1_response, tenant_id")
      .eq("slug", slug)
      .maybeSingle();

    if (dashboardError) {
      throw dashboardError;
    }

    if (!dashboard) {
      throw new Error(`Dashboard with slug ${slug} not found`);
    }

    if (dashboard.tenant_id) {
      if (tenantId && dashboard.tenant_id !== tenantId) {
        return jsonResponse({ error: "Forbidden" }, { status: 403 });
      }

      tenantId = dashboard.tenant_id;
    }

    if (!tenantId) {
      return jsonResponse({ error: "Tenant context required" }, { status: 403 });
    }

    const shouldRespectPreferences =
      typeof respect_preferences === "boolean"
        ? respect_preferences
        : trigger !== "manual" && trigger !== "test";

    if (shouldRespectPreferences && !isTriggerAllowed(emailPreferences, trigger)) {
      return jsonResponse(
        {
          slug,
          trigger,
          skipped: true,
          reason: `Trigger "${trigger}" disabled by user preferences`,
          subject: null,
          preferences: emailPreferences,
        },
        { status: 202 },
      );
    }

    const rawContent = flattenC1Content(dashboard.c1_response);
    const structured = parseStructuredSummary(rawContent);

    const metadata = extractDashboardMetadata(dashboard.c1_response);
    const subjectOverride = typeof subject === "string" && subject.trim().length > 0 ? subject.trim() : null;
    const emailSubject = subjectOverride
      ? subjectOverride
      : resolveSubjectTemplate(
          emailPreferences.subjectTemplate,
          slug,
          metadata,
          subject ?? metadata.title ?? null,
          emailPreferences.timezone,
        );
    const emailHeading = metadata.title ?? emailSubject;
    const html = buildHtmlEmail(emailHeading, structured);
    const text = buildTextEmail(emailHeading, structured);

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

    const emailData = (await emailResponse.json()) as ResendEmailResponse;

    await supabaseAdmin.from("analytics_event").insert({
      tenant_id: tenantId,
      event: "email_summary_sent",
      report_slug: slug,
      meta: {
        to: toList,
        email_id: emailData?.id ?? null,
        trigger,
        subject: emailSubject,
      },
    });

    return jsonResponse({
      slug,
      emailId: emailData?.id ?? null,
      subject: emailSubject,
      trigger,
      preferences: emailPreferences,
    });
  } catch (error) {
    console.error("Error in email-summary function:", error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
});
