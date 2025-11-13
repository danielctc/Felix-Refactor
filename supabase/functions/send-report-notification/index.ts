import { Resend } from "npm:resend@4.0.0";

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
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.error('[send-report-notification] RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Email service not configured' }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { reportSlug, userEmail, reportTitle, reportType } = await req.json() as NotificationRequest;

    if (!reportSlug || !userEmail || !reportTitle) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const resend = new Resend(resendApiKey);
    
    const reportUrl = `${Deno.env.get('SUPABASE_URL')?.replace('/v1', '')}/d/${reportSlug}`;
    
    console.log(`[send-report-notification] Sending notification for report: ${reportSlug} to ${userEmail}`);
    
    const { data, error } = await resend.emails.send({
      from: 'Reports <noreply@disruptive.live>',
      to: [userEmail],
      subject: `Your ${reportTitle} is Ready! 📊`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Report Ready! 🎉</h1>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p style="font-size: 18px; margin-bottom: 20px;">Hi there!</p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                Great news! Your report <strong>${reportTitle}</strong> has been successfully generated and is ready to view.
              </p>
              
              ${reportType ? `<p style="font-size: 14px; color: #6b7280; margin-bottom: 20px;">Report Type: <strong>${reportType}</strong></p>` : ''}
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${reportUrl}" 
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  View Your Report
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                You can access your report at any time from your dashboard.
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
              <p>Powered by Disruptive.Live</p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('[send-report-notification] Resend error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('[send-report-notification] Email sent successfully:', data);

    return new Response(
      JSON.stringify({ success: true, data }),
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