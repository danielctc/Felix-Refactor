import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ExportPdfRequest {
  slug: string;
  email?: string;
}

function parseExportPdfRequest(raw: unknown): ExportPdfRequest | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const slugValue = candidate.slug;

  if (typeof slugValue !== "string") {
    return null;
  }

  const slug = slugValue.trim();

  if (!slug) {
    return null;
  }

  return { slug };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let parsedBody: unknown;
    try {
      parsedBody = await req.json();
    } catch (error) {
      console.error("Failed to parse request body for export-pdf:", error);
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = parseExportPdfRequest(parsedBody);

    if (!body) {
      return new Response(
        JSON.stringify({ error: "Invalid request body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

  const { slug, email: recipientEmail } = body;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server configuration error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!resendApiKey) {
    return new Response(JSON.stringify({ error: "Email service not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const adminSupabase = createClient(supabaseUrl, serviceRoleKey);
  const resend = new Resend(resendApiKey);

  // Get user email from auth if not provided
  const authHeader = req.headers.get("Authorization");
  let userEmail = recipientEmail;
  
  if (!userEmail && authHeader) {
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await adminSupabase.auth.getUser(token);
    if (!userError && user?.email) {
      userEmail = user.email;
    }
  }

  if (!userEmail) {
    return new Response(
      JSON.stringify({ error: "Email address required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

    // Fetch the dashboard data
    const { data: dashboard, error: dashboardError } = await adminSupabase
      .from("dashboard")
      .select("*")
      .eq("slug", slug)
      .single();

    if (dashboardError || !dashboard) {
      return new Response(
        JSON.stringify({ error: "Dashboard not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch active sponsors/advertisements
    const { data: sponsors } = await adminSupabase
      .from("advertisements")
      .select("*")
      .eq("is_active", true)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    // Fetch app settings for logo
    const { data: appSettings } = await adminSupabase
      .from("app_settings")
      .select("hero_image_url, hero_image_alt")
      .single();

    // Build HTML content for PDF generation
    const html = generatePdfHtml(dashboard, sponsors || [], appSettings);

    // Use a PDF generation service (e.g., Puppeteer Cloud or similar)
    // For now, we'll store the HTML and return a link
    const timestamp = new Date().toISOString();
    const fileName = `${slug}-${timestamp}.html`;
    const storagePath = `exports/${fileName}`;

    // Store the HTML file in storage
    const { error: uploadError } = await adminSupabase.storage
      .from("partner-logos")
      .upload(storagePath, html, {
        contentType: "text/html",
        upsert: true,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(
        JSON.stringify({ error: "Failed to store export file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate a signed URL (valid for 1 hour)
    const { data: signedUrlData, error: signedUrlError } = await adminSupabase.storage
      .from("partner-logos")
      .createSignedUrl(storagePath, 3600);

    if (signedUrlError || !signedUrlData) {
      console.error("Signed URL error:", signedUrlError);
      return new Response(
        JSON.stringify({ error: "Failed to generate download link" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString();

    // Track export analytics
    await adminSupabase.from("analytics_event").insert({
      event: "report_exported",
      report_slug: slug,
      meta: { format: "pdf", timestamp, email_sent: true },
    });

    // Send email with PDF link via Resend
    try {
      const emailResponse = await resend.emails.send({
        from: "Reports <development@comparethecloud.net>",
        to: [userEmail],
        subject: `Your Report: ${dashboard.slug}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #111827;">Your Report is Ready!</h1>
            <p style="color: #374151; line-height: 1.6;">
              Thank you for generating a report. Your PDF export is now ready for download.
            </p>
            
            <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h2 style="color: #374151; margin-top: 0;">Report Details</h2>
              <p style="margin: 5px 0;"><strong>Report ID:</strong> ${dashboard.slug}</p>
              <p style="margin: 5px 0;"><strong>Generated:</strong> ${new Date().toLocaleDateString()}</p>
              <p style="margin: 5px 0;"><strong>Expires:</strong> ${new Date(expiresAt).toLocaleDateString()} at ${new Date(expiresAt).toLocaleTimeString()}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${signedUrlData.signedUrl}" 
                 style="display: inline-block; background: #3b82f6; color: white; padding: 12px 32px; 
                        text-decoration: none; border-radius: 6px; font-weight: 600;">
                Download Your Report
              </a>
            </div>

            <p style="color: #6b7280; font-size: 0.875rem;">
              <strong>Note:</strong> This download link will expire in 1 hour for security reasons.
            </p>

            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; 
                        color: #6b7280; font-size: 0.875rem;">
              <p>Need help? Contact our support team.</p>
            </div>
          </div>
        `,
      });

      console.log("Email sent successfully:", emailResponse);

      return new Response(
        JSON.stringify({
          success: true,
          email_sent: true,
          email_id: emailResponse.id,
          signed_url: signedUrlData.signedUrl,
          expires_at: expiresAt,
          storage_path: storagePath,
          bucket: "partner-logos",
          recipient: userEmail,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (emailError) {
      console.error("Email send failed:", emailError);
      
      // Still return success with download link even if email fails
      return new Response(
        JSON.stringify({
          success: true,
          email_sent: false,
          email_error: emailError instanceof Error ? emailError.message : "Unknown error",
          signed_url: signedUrlData.signedUrl,
          expires_at: expiresAt,
          storage_path: storagePath,
          bucket: "partner-logos",
          message: "Export successful but email delivery failed. Use the download link below.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    console.error("Export error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Export failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generatePdfHtml(dashboard: any, sponsors: any[], appSettings: any): string {
  const c1Response = dashboard.c1_response || {};
  const logoUrl = appSettings?.hero_image_url || "";
  const logoAlt = appSettings?.hero_image_alt || "Logo";
  const featuredType = dashboard.featured_type;

  // Extract partners from c1_response
  const partners = c1Response.partners?.items || [];
  const partnersSummary = c1Response.partners?.summary || "";

  // Extract other sections
  const title = c1Response.title || dashboard.slug;
  const summary = c1Response.summary || "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    @page {
      margin: 2cm;
      size: A4;
    }
    body {
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 210mm;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 40px;
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 20px;
    }
    .logo {
      max-width: 150px;
      height: auto;
    }
    .report-meta {
      text-align: right;
      font-size: 0.875rem;
      color: #6b7280;
    }
    h1 {
      font-size: 2rem;
      font-weight: 700;
      margin: 20px 0;
      color: #111827;
    }
    h2 {
      font-size: 1.5rem;
      font-weight: 600;
      margin: 30px 0 15px;
      color: #374151;
    }
    .summary {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .partners-section {
      margin-top: 40px;
    }
    .partner-card {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 15px;
      page-break-inside: avoid;
    }
    .partner-name {
      font-weight: 600;
      font-size: 1.125rem;
      margin-bottom: 8px;
    }
    .partner-category {
      color: #6b7280;
      font-size: 0.875rem;
      margin-bottom: 10px;
    }
    .partner-summary {
      margin-bottom: 10px;
    }
    .sponsor-section {
      margin-top: 50px;
      padding-top: 30px;
      border-top: 2px solid #e5e7eb;
      page-break-before: always;
    }
    .sponsor-card {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
      background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%);
    }
    .sponsor-badge {
      background: #3b82f6;
      color: white;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.75rem;
      display: inline-block;
      margin-bottom: 10px;
    }
    .sponsor-title {
      font-weight: 600;
      font-size: 1.125rem;
      margin-bottom: 8px;
    }
    .sponsor-image {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      margin-top: 10px;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 0.875rem;
      color: #6b7280;
    }
    .featured-banner {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 15px 20px;
      margin-bottom: 30px;
      border-radius: 8px;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
      border: 2px solid #3b82f6;
    }
    .featured-logo {
      max-width: 80px;
      height: auto;
    }
    .featured-badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 20px;
      background: #3b82f6;
      color: white;
      font-weight: 600;
      font-size: 0.875rem;
    }
  </style>
</head>
<body>
  <div class="header">
    ${logoUrl ? `<img src="${logoUrl}" alt="${logoAlt}" class="logo">` : '<div></div>'}
    <div class="report-meta">
      <div>Generated: ${new Date().toLocaleDateString()}</div>
      <div>Report ID: ${dashboard.slug}</div>
    </div>
  </div>

  ${featuredType ? `
    <div class="featured-banner">
      ${featuredType === 'analyst_pick' && logoUrl ? `<img src="${logoUrl}" alt="${logoAlt}" class="featured-logo">` : ''}
      <span class="featured-badge">
        ${featuredType === 'analyst_pick' ? '⭐ Analyst Pick' : '👥 Community Pick'}
      </span>
    </div>
  ` : ''}

  <h1>${title}</h1>

  ${summary ? `<div class="summary">${summary}</div>` : ''}

  ${partners.length > 0 ? `
    <div class="partners-section">
      <h2>Strategic Partners</h2>
      ${partnersSummary ? `<p>${partnersSummary}</p>` : ''}
      ${partners.map((partner: any) => `
        <div class="partner-card">
          <div class="partner-name">${partner.name || 'Unnamed Partner'}</div>
          ${partner.category ? `<div class="partner-category">${partner.category}</div>` : ''}
          ${partner.summary ? `<div class="partner-summary">${partner.summary}</div>` : ''}
          ${partner.impact ? `<div>${partner.impact}</div>` : ''}
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${sponsors.length > 0 ? `
    <div class="sponsor-section">
      <h2>Sponsored Content</h2>
      ${sponsors.map((sponsor: any) => `
        <div class="sponsor-card">
          <span class="sponsor-badge">Sponsored</span>
          <div class="sponsor-title">${sponsor.title}</div>
          ${sponsor.description ? `<p>${sponsor.description}</p>` : ''}
          ${sponsor.image_url ? `<img src="${sponsor.image_url}" alt="${sponsor.title}" class="sponsor-image">` : ''}
          ${sponsor.link_url ? `<p><a href="${sponsor.link_url}" target="_blank">${sponsor.link_url}</a></p>` : ''}
        </div>
      `).join('')}
    </div>
  ` : ''}

  <div class="footer">
    <p>This report was generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
  </div>
</body>
</html>
  `;
}
