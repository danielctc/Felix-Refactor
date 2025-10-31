import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import chromium from "https://deno.land/x/chromium@v112.0.0/mod.ts";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const requestSchema = z.object({
  slug: z.string().min(1).max(128).regex(/^[a-zA-Z0-9-_]+$/),
});

type RequestPayload = z.infer<typeof requestSchema>;

type AuthSuccess = {
  success: true;
  user: { id: string; email?: string | null };
  supabase: ReturnType<typeof createClient>;
};

type AuthError = {
  success: false;
  status: number;
  message: string;
};

type AuthResult = AuthSuccess | AuthError;

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function authenticateRequest(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return {
      success: false,
      status: 401,
      message: "Missing Authorization header",
    };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase environment variables");
    return {
      success: false,
      status: 500,
      message: "Server configuration error",
    };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    console.error("Auth error", error);
    return { success: false, status: 401, message: "Unauthorized" };
  }

  return { success: true, user, supabase };
}

async function renderDashboardPdf(slug: string): Promise<Uint8Array> {
  const dashboardBaseUrl =
    Deno.env.get("DASHBOARD_RENDER_URL") ?? Deno.env.get("SITE_URL");

  if (!dashboardBaseUrl) {
    throw new Error(
      "Missing DASHBOARD_RENDER_URL (or SITE_URL) environment variable",
    );
  }

  const url = new URL(`/d/${slug}`, dashboardBaseUrl).toString();

  const browser = await chromium.puppeteer.launch({
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle0", timeout: 60_000 });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });

    if (!(pdf instanceof Uint8Array)) {
      throw new Error("PDF generation failed");
    }

    return pdf;
  } finally {
    await browser.close();
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authResult = await authenticateRequest(req);
  if (!authResult.success) {
    return jsonResponse(authResult.status, { error: authResult.message });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { error: "Server configuration error" });
  }

  let payload: RequestPayload;
  try {
    const body = await req.json();
    payload = requestSchema.parse(body);
  } catch (err) {
    console.error("Invalid request payload", err);
    const message = err instanceof z.ZodError
      ? "Invalid request payload"
      : "Invalid JSON body";
    return jsonResponse(400, { error: message });
  }

  const { slug } = payload;

  try {
    const pdf = await renderDashboardPdf(slug);

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const bucket = Deno.env.get("REPORT_EXPORT_BUCKET") ?? "report-exports";
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const storagePath = `${slug}/${timestamp}.pdf`;

    const { error: uploadError } = await adminClient.storage
      .from(bucket)
      .upload(storagePath, pdf, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      console.error("Failed to upload PDF", uploadError);
      throw new Error("Failed to upload PDF to storage");
    }

    const expiresIn = 60 * 60; // one hour
    const { data: signedData, error: signedError } = await adminClient.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresIn);

    if (signedError || !signedData?.signedUrl) {
      console.error("Failed to create signed URL", signedError);
      throw new Error("Failed to create a signed download link");
    }

    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    return jsonResponse(200, {
      slug,
      storage_path: storagePath,
      signed_url: signedData.signedUrl,
      expires_at: expiresAt,
      bucket,
    });
  } catch (err) {
    console.error("Failed to export dashboard", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse(500, { error: message });
  }
});
