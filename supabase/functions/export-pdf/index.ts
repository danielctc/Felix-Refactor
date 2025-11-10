// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";
import { chromium } from "https://deno.land/x/chromium@0.1.2/mod.ts";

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
  const emailValue = candidate.email;

  if (typeof slugValue !== "string") {
    return null;
  }

  const slug = slugValue.trim();

  if (!slug) {
    return null;
  }

  const parsed: ExportPdfRequest = { slug };

  if (typeof emailValue === "string" && emailValue.trim()) {
    parsed.email = emailValue.trim();
  }

  return parsed;
}

async function renderHtmlToPdf(html: string): Promise<Uint8Array> {
  const executablePath = await chromium.executablePath();

  const browser = await chromium.puppeteer.launch({
    args: [
      ...chromium.args,
      "--no-sandbox",
      "--disable-gpu",
      "--font-render-hinting=medium",
    ],
    defaultViewport: { width: 1280, height: 720 },
    executablePath,
    headless: true,
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        right: "15mm",
        bottom: "20mm",
        left: "15mm",
      },
      preferCSSPageSize: true,
    });

    return pdf;
  } finally {
    await browser.close();
  }
}

serve(async (req: Request) => {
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

    // Render the HTML into a PDF binary
    const pdfBytes = await renderHtmlToPdf(html);

    const timestamp = new Date().toISOString();
    const fileName = `${slug}-${timestamp}.pdf`;
    const storagePath = `exports/${fileName}`;

    // Store the PDF file in storage
    const { error: uploadError } = await adminSupabase.storage
      .from("partner-logos")
      .upload(storagePath, pdfBytes, {
        contentType: "application/pdf",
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
      meta: { format: "pdf", timestamp, email_sent: true, storage_path: storagePath },
    });

    // Send email with PDF link via Resend
    try {
      const emailResponse = await resend.emails.send({
        from: "Reports <mailing@mailing.comparethecloud.net>",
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
                Download Your PDF Report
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
          content_type: "application/pdf",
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
          content_type: "application/pdf",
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

function renderContent(content: any[]): string {
  if (!Array.isArray(content)) return '';
  
  return content.map((item: any) => {
    if (item.component === 'TextContent' && item.props?.textMarkdown) {
      // Simple markdown to HTML conversion
      let text = item.props.textMarkdown;
      // Convert headers
      text = text.replace(/^### (.*$)/gim, '<h3>$1</h3>');
      text = text.replace(/^## (.*$)/gim, '<h3>$1</h3>');
      // Convert bold
      text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      // Convert line breaks
      text = text.replace(/\n\n/g, '</p><p>');
      return `<div class="text-content"><p>${text}</p></div>`;
    }
    
    if (item.component === 'List' && item.props?.items) {
      return `
        <ul class="content-list">
          ${item.props.items.map((listItem: any) => `
            <li>
              <strong>${listItem.title || ''}</strong>
              ${listItem.subtitle ? `<p>${listItem.subtitle}</p>` : ''}
            </li>
          `).join('')}
        </ul>
      `;
    }

    if (item.component === 'Steps' && item.props?.children) {
      return `
        <ol class="steps-list">
          ${item.props.children.map((step: any) => `
            <li>
              <strong>${step.props?.title || ''}</strong>
              ${step.props?.details ? renderContent([step.props.details]) : ''}
            </li>
          `).join('')}
        </ol>
      `;
    }

    if (item.component === 'CalloutV2' && item.props) {
      return `
        <div class="callout callout-${item.props.variant || 'info'}">
          ${item.props.title ? `<strong>${item.props.title}</strong>` : ''}
          ${item.props.description ? `<p>${item.props.description}</p>` : ''}
        </div>
      `;
    }

    // Skip charts and complex components for PDF
    if (item.component && item.component.includes('Chart')) {
      const chartData = item.props?.chartData;
      if (chartData && chartData.data) {
        const header = chartData.header?.props;
        let tableHtml = '<div class="chart-section">';
        
        if (header) {
          tableHtml += `<h3 class="chart-title">${header.heading || 'Chart'}</h3>`;
          if (header.description) {
            tableHtml += `<p class="chart-description">${header.description}</p>`;
          }
        }

        // Handle different chart data formats
        if (Array.isArray(chartData.data)) {
          // PieChart/RadialChart format: array of {category, value}
          tableHtml += `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                ${chartData.data.map((row: any) => `
                  <tr>
                    <td>${row.category || row.name || ''}</td>
                    <td>${row.value !== undefined ? row.value : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        } else if (chartData.data.labels && chartData.data.series) {
          // Bar/Line/Area chart format: {labels: [], series: [{category, values}]}
          const labels = chartData.data.labels;
          const series = chartData.data.series;
          
          tableHtml += `
            <table class="data-table">
              <thead>
                <tr>
                  <th>${item.props?.xAxisLabel || 'Category'}</th>
                  ${series.map((s: any) => `<th>${s.category || 'Series'}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${labels.map((label: string, idx: number) => `
                  <tr>
                    <td>${label}</td>
                    ${series.map((s: any) => `<td>${s.values[idx] !== undefined ? s.values[idx] : '-'}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        }
        
        tableHtml += '</div>';
        return tableHtml;
      }
      return `<div class="chart-placeholder">[Chart: ${item.component}]</div>`;
    }

    return '';
  }).join('');
}

function generatePdfHtml(dashboard: any, sponsors: any[], appSettings: any): string {
  const c1Response = dashboard.c1_response || {};
  const logoUrl = appSettings?.hero_image_url || "";
  const logoAlt = appSettings?.hero_image_alt || "Logo";
  const featuredType = dashboard.featured_type;

  // Extract data
  const partners = c1Response.partners?.items || [];
  const partnersSummary = c1Response.partners?.summary || "";
  
  // Try to extract from Thesys component tree
  const component = c1Response.component;
  let title = dashboard.slug;
  let subtitle = "";
  let contentSections = [];

  if (component && component.props && component.props.children) {
    const children = component.props.children;
    
    // Extract header
    const header = children.find((c: any) => c.component === "Header");
    if (header) {
      title = header.props.title || title;
      subtitle = header.props.subtitle || "";
    }

    // Extract accordion sections
    const accordion = children.find((c: any) => c.props && c.props.sections);
    if (accordion && accordion.props.sections) {
      contentSections = accordion.props.sections;
    }
  }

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
    .subtitle {
      font-size: 1.125rem;
      color: #6b7280;
      margin-bottom: 30px;
    }
    .summary {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .content-sections {
      margin: 30px 0;
    }
    .section {
      margin-bottom: 40px;
      page-break-inside: avoid;
    }
    .text-content {
      line-height: 1.8;
      margin: 15px 0;
    }
    .text-content p {
      margin: 10px 0;
    }
    .text-content h3 {
      font-size: 1.25rem;
      font-weight: 600;
      margin: 20px 0 10px;
      color: #374151;
    }
    .content-list {
      list-style: none;
      padding: 0;
      margin: 20px 0;
    }
    .content-list li {
      padding: 15px;
      margin-bottom: 10px;
      background: #f9fafb;
      border-radius: 6px;
      border-left: 3px solid #3b82f6;
    }
    .content-list li strong {
      display: block;
      font-size: 1.0625rem;
      margin-bottom: 5px;
      color: #111827;
    }
    .content-list li p {
      margin: 5px 0 0;
      color: #6b7280;
    }
    .steps-list {
      counter-reset: step-counter;
      list-style: none;
      padding: 0;
    }
    .steps-list li {
      counter-increment: step-counter;
      padding: 20px;
      margin-bottom: 15px;
      background: #f9fafb;
      border-radius: 8px;
      position: relative;
      padding-left: 60px;
    }
    .steps-list li::before {
      content: counter(step-counter);
      position: absolute;
      left: 20px;
      top: 20px;
      background: #3b82f6;
      color: white;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
    }
    .callout {
      padding: 15px 20px;
      border-radius: 8px;
      margin: 20px 0;
      border-left: 4px solid;
    }
    .callout-info {
      background: #eff6ff;
      border-color: #3b82f6;
      color: #1e40af;
    }
    .callout-warning {
      background: #fef3c7;
      border-color: #f59e0b;
      color: #92400e;
    }
    .callout-success {
      background: #d1fae5;
      border-color: #10b981;
      color: #065f46;
    }
    .chart-placeholder {
      background: #f3f4f6;
      padding: 40px;
      text-align: center;
      color: #6b7280;
      border-radius: 8px;
      margin: 20px 0;
      font-style: italic;
    }
    .chart-section {
      margin: 30px 0;
      page-break-inside: avoid;
    }
    .chart-title {
      font-size: 1.25rem;
      font-weight: 600;
      margin-bottom: 8px;
      color: #111827;
    }
    .chart-description {
      color: #6b7280;
      font-size: 0.875rem;
      margin-bottom: 15px;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
      background: white;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .data-table thead {
      background: #f9fafb;
      border-bottom: 2px solid #e5e7eb;
    }
    .data-table th {
      padding: 12px 15px;
      text-align: left;
      font-weight: 600;
      color: #374151;
      font-size: 0.875rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .data-table td {
      padding: 12px 15px;
      border-bottom: 1px solid #e5e7eb;
      color: #111827;
    }
    .data-table tbody tr:last-child td {
      border-bottom: none;
    }
    .data-table tbody tr:hover {
      background: #f9fafb;
    }
    .data-table th:first-child,
    .data-table td:first-child {
      font-weight: 500;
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

  ${subtitle ? `<p class="subtitle">${subtitle}</p>` : ''}

  ${contentSections.length > 0 ? `
    <div class="content-sections">
      ${contentSections.map((section: any) => `
        <div class="section">
          <h2>${section.trigger || 'Section'}</h2>
          ${section.content ? renderContent(section.content) : ''}
        </div>
      `).join('')}
    </div>
  ` : ''}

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
