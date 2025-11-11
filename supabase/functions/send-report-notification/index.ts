declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined; };
};

declare function createClient(url: string, key: string, options?: any): any;
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationRequest {
  reportSlug: string;
  userEmail: string;
  reportTitle: string;
  reportType?: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resend = new Resend(Deno.env.get('RESEND_API_KEY') as string);
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { reportSlug, userEmail, reportTitle, reportType } = await req.json() as NotificationRequest;

    console.log(`[send-report-notification] Sending email for report: ${reportSlug} to ${userEmail}`);

    // Get custom domain settings or use default
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'reports@canvaslens.ai';
    const fromName = Deno.env.get('RESEND_FROM_NAME') || 'Canvas Lens Reports';
    
    // Construct report URL
    const reportUrl = `${Deno.env.get('VITE_SUPABASE_URL')?.replace('/rest/v1', '')}/reports/${reportSlug}`;
    
    // Get report summary if available
    const { data: report } = await supabase
      .from('reports')
      .select('summary, c1_response')
      .eq('slug', reportSlug)
      .single();

    const summary = report?.summary || 'Your report has been generated and is ready to view.';
    
    // Create HTML email template
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
    .summary { background: #f9fafb; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .cta-button:hover { background: #5568d3; }
    .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0; font-size: 28px;">Your Report is Ready! 📊</h1>
    </div>
    <div class="content">
      <h2 style="color: #667eea; margin-top: 0;">${reportTitle}</h2>
      
      ${reportType ? `<p><strong>Type:</strong> ${reportType}</p>` : ''}
      
      <div class="summary">
        <p style="margin: 0;"><strong>Summary:</strong> ${summary}</p>
      </div>
      
      <p>Your comprehensive report has been successfully generated and is now available to view.</p>
      
      <div style="text-align: center;">
        <a href="${reportUrl}" class="cta-button">View Full Report</a>
      </div>
      
      <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
        This report includes detailed analysis, charts, and actionable insights tailored to your requirements.
      </p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Canvas Lens. All rights reserved.</p>
      <p style="font-size: 12px;">This email was sent because you requested a report generation.</p>
    </div>
  </div>
</body>
</html>
    `;

    // Send email via Resend
    const emailResult = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: [userEmail],
      subject: `Your Report is Ready: ${reportTitle}`,
      html: htmlContent,
    });

    if ('error' in emailResult && emailResult.error) {
      console.error('[send-report-notification] Resend error:', emailResult.error);
      const errorMsg = typeof emailResult.error === 'string' ? emailResult.error : 'Failed to send email';
      throw new Error(errorMsg);
    }

    console.log(`[send-report-notification] Email sent successfully:`, emailResult);

    return new Response(
      JSON.stringify({ success: true, messageId: emailResult.id }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: any) {
    console.error('[send-report-notification] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});