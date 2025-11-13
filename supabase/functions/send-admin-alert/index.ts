import { Resend } from "npm:resend@4.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AdminAlertRequest {
  reportSlug: string;
  userEmail: string;
  userName?: string;
  reportTitle: string;
  errorMessage: string;
  reportType?: string;
  requestId?: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.error('[send-admin-alert] RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Email service not configured' }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { 
      reportSlug, 
      userEmail, 
      userName,
      reportTitle, 
      errorMessage,
      reportType,
      requestId 
    } = await req.json() as AdminAlertRequest;

    if (!reportSlug || !userEmail || !reportTitle || !errorMessage) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const resend = new Resend(resendApiKey);
    
    const dashboardUrl = `${Deno.env.get('SUPABASE_URL')?.replace('/v1', '')}/admin/report-costs`;
    const reportUrl = `${Deno.env.get('SUPABASE_URL')?.replace('/v1', '')}/d/${reportSlug}`;
    
    console.log(`[send-admin-alert] Sending failure alert for report: ${reportSlug}`);
    
    const { data, error } = await resend.emails.send({
      from: 'System Alerts <alerts@disruptive.live>',
      to: ['success@disruptive.live'],
      subject: `⚠️ Report Generation Failed: ${reportTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 40px 20px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">⚠️ Report Generation Failed</h1>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <h2 style="color: #dc2626; margin-top: 0;">Failure Details</h2>
              
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">Report Title:</td>
                  <td style="padding: 12px 0;">${reportTitle}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">Report Slug:</td>
                  <td style="padding: 12px 0;"><code style="background: #f3f4f6; padding: 2px 6px; border-radius: 3px; font-size: 13px;">${reportSlug}</code></td>
                </tr>
                ${reportType ? `
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">Report Type:</td>
                  <td style="padding: 12px 0;">${reportType}</td>
                </tr>
                ` : ''}
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">User:</td>
                  <td style="padding: 12px 0;">${userName || userEmail}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">User Email:</td>
                  <td style="padding: 12px 0;">${userEmail}</td>
                </tr>
                ${requestId ? `
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280;">Request ID:</td>
                  <td style="padding: 12px 0;"><code style="background: #f3f4f6; padding: 2px 6px; border-radius: 3px; font-size: 13px;">${requestId}</code></td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 12px 0; font-weight: 600; color: #6b7280; vertical-align: top;">Error:</td>
                  <td style="padding: 12px 0;">
                    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 12px; border-radius: 4px;">
                      <code style="font-size: 13px; color: #dc2626; word-break: break-word;">${errorMessage}</code>
                    </div>
                  </td>
                </tr>
              </table>
              
              <div style="margin: 30px 0; text-align: center;">
                <a href="${reportUrl}" 
                   style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin-right: 10px;">
                  View Report
                </a>
                <a href="${dashboardUrl}" 
                   style="display: inline-block; background: #6b7280; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                  Admin Dashboard
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                This is an automated alert from the report generation system. Please investigate and take appropriate action.
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
              <p>System Alerts • Disruptive.Live</p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('[send-admin-alert] Resend error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('[send-admin-alert] Admin alert sent successfully:', data);

    return new Response(
      JSON.stringify({ success: true, data }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: any) {
    console.error('[send-admin-alert] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
