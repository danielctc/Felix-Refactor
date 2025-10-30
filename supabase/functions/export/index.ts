import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { chromium } from "https://deno.land/x/playwright@v1.42.0/mod.ts";
import type { Browser } from "https://deno.land/x/playwright@v1.42.0/mod.ts";

type ExportRequest = {
  slug: string;
  tenant_id?: string;
  wait_ms?: number;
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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let browser: Browser | null = null;

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Missing Authorization header" }, { status: 401 });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      throw new Error("Supabase environment variables are not fully configured");
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseUser.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      return jsonResponse({ error: "Invalid authentication token" }, { status: 401 });
    }

    const { data: roles, error: rolesError } = await supabaseUser
      .from("user_roles")
      .select("role");

    if (rolesError) {
      throw rolesError;
    }

    const hasAdminRole = roles?.some(({ role }) => role === "admin") ?? false;
    if (!hasAdminRole) {
      return jsonResponse({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { slug, tenant_id, wait_ms = 1500 }: ExportRequest = await req.json();

    if (!slug) {
      throw new Error("Missing slug in request body");
    }

    const appUrl = Deno.env.get("APP_URL");
    if (!appUrl) {
      throw new Error("APP_URL environment variable not configured");
    }

    const reportsBucket = Deno.env.get("REPORTS_BUCKET") ?? "reports";

    console.log(`Rendering slug ${slug} to PDF using Playwright`);

    browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
      headless: true,
    });

    const page = await browser.newPage();
    const targetUrl = new URL(`/d/${slug}`, appUrl).toString();
    await page.goto(targetUrl, { waitUntil: "networkidle" });
    if (wait_ms > 0) {
      await page.waitForTimeout(wait_ms);
    }

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
    });

    const blob = new Blob([pdfBuffer], { type: "application/pdf" });

    const filePath = `${slug}/${Date.now()}.pdf`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(reportsBucket)
      .upload(filePath, blob, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from(reportsBucket)
      .createSignedUrl(filePath, 60 * 60 * 24);

    if (signedUrlError) {
      throw signedUrlError;
    }

    const { data: reportRecord, error: reportError } = await supabaseAdmin
      .from("report")
      .insert({
        slug,
        tenant_id,
        storage_path: filePath,
        signed_url: signedUrlData.signedUrl,
        generated_at: new Date().toISOString(),
      })
      .select()
      .maybeSingle();

    if (reportError) {
      throw reportError;
    }

    await supabaseAdmin.from("analytics_event").insert({
      tenant_id,
      event: "report_exported",
      report_slug: slug,
      meta: {
        storage_path: filePath,
      },
    });

    return jsonResponse({
      slug,
      storagePath: filePath,
      signedUrl: signedUrlData.signedUrl,
      report: reportRecord,
    });
  } catch (error) {
    console.error("Error in export function:", error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  } finally {
    if (browser) {
      await browser.close();
    }
  }
});
