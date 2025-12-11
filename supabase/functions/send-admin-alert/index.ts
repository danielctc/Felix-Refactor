const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AdminAlertRequest {
  alertType: 'quota_exhausted' | 'quota_low' | 'report_failed' | 'general';
  reportSlug?: string;
  userEmail: string;
  userName?: string;
  reportTitle?: string;
  errorMessage?: string;
  reportType?: string;
  requestId?: string;
  tokensRemaining?: number;
  userId?: string;
}

// Send email using Resend API directly
async function sendEmail(to: string, subject: string, html: string): Promise<{ success: boolean; id?: string; error?: string }> {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  
  if (!RESEND_API_KEY) {
    console.error('[send-admin-alert] RESEND_API_KEY not configured');
    return { success: false, error: 'RESEND_API_KEY not configured' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Compare the Cloud <onboarding@resend.dev>',
        to: [to],
        subject: subject,
        html: html,
      }),
    });

    const data = await response.json() as { id?: string; message?: string };
    
    if (!response.ok) {
      console.error('[send-admin-alert] Resend API error:', data);
      return { success: false, error: data.message || 'Failed to send email' };
    }

    return { success: true, id: data.id };
  } catch (error: any) {
    console.error('[send-admin-alert] Email send error:', error);
    return { success: false, error: error.message };
  }
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      alertType = 'general',
      reportSlug, 
      userEmail, 
      userName,
      reportTitle, 
      errorMessage,
      reportType,
      requestId,
      tokensRemaining,
      userId
    } = await req.json() as AdminAlertRequest;

    if (!userEmail) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: userEmail' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Build email content based on alert type
    let subject = '';
    let htmlContent = '';
    
    const timestamp = new Date().toISOString();
    const userDisplay = userName || userEmail;

    switch (alertType) {
      case 'quota_exhausted':
        subject = `⚠️ User Quota Exhausted: ${userDisplay}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px;">
              🚨 User Credit Quota Exhausted
            </h1>
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <p style="margin: 0; color: #dc2626; font-weight: bold;">A user has run out of report generation credits.</p>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold; width: 150px;">User:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Email:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userEmail}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">User ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-family: monospace; font-size: 12px;">${userId || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Tokens Remaining:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #dc2626; font-weight: bold;">${tokensRemaining ?? 0}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Timestamp:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp}</td>
              </tr>
              ${reportTitle ? `
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Last Report:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${reportTitle}</td>
              </tr>
              ` : ''}
            </table>
            <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin-top: 16px;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">
                <strong>Action Required:</strong> A user has requested additional credits. Review their account and consider allocating more.
              </p>
            </div>
          </div>
        `;
        break;

      case 'quota_low':
        subject = `⚡ Low Credit Warning: ${userDisplay}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #f59e0b; border-bottom: 2px solid #f59e0b; padding-bottom: 10px;">
              ⚡ User Credit Balance Low
            </h1>
            <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <p style="margin: 0; color: #b45309; font-weight: bold;">A user's credit balance is running low.</p>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold; width: 150px;">User:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Email:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userEmail}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">User ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-family: monospace; font-size: 12px;">${userId || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Tokens Remaining:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #f59e0b; font-weight: bold;">${tokensRemaining ?? 0}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Timestamp:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp}</td>
              </tr>
            </table>
            <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin-top: 16px;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">
                This is an informational alert. The user can still generate reports until their credits are exhausted.
              </p>
            </div>
          </div>
        `;
        break;

      case 'report_failed':
        subject = `❌ Report Generation Failed: ${reportTitle || reportSlug || 'Unknown'}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px;">
              ❌ Report Generation Failed
            </h1>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold; width: 150px;">Report Title:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${reportTitle || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Report Slug:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-family: monospace;">${reportSlug || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Report Type:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${reportType || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">User:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">User Email:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userEmail}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Request ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-family: monospace; font-size: 12px;">${requestId || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Timestamp:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp}</td>
              </tr>
            </table>
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <p style="margin: 0 0 8px 0; font-weight: bold; color: #dc2626;">Error Message:</p>
              <pre style="margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 13px; color: #7f1d1d;">${errorMessage || 'No error message provided'}</pre>
            </div>
          </div>
        `;
        break;

      default:
        subject = `📋 Admin Alert: ${reportTitle || 'System Notification'}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #3b82f6; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">
              📋 Admin Alert
            </h1>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              ${reportTitle ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Subject:</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${reportTitle}</td></tr>` : ''}
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">User:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${userDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Timestamp:</td>
                <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp}</td>
              </tr>
            </table>
            ${errorMessage ? `
            <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <p style="margin: 0 0 8px 0; font-weight: bold;">Details:</p>
              <p style="margin: 0;">${errorMessage}</p>
            </div>
            ` : ''}
          </div>
        `;
    }

    // Log the alert
    console.log('='.repeat(80));
    console.log(`📧 ADMIN ALERT: ${alertType.toUpperCase()}`);
    console.log('='.repeat(80));
    console.log(`User: ${userDisplay} (${userEmail})`);
    console.log(`Alert Type: ${alertType}`);
    if (tokensRemaining !== undefined) console.log(`Tokens Remaining: ${tokensRemaining}`);
    if (reportSlug) console.log(`Report Slug: ${reportSlug}`);
    if (errorMessage) console.log(`Error: ${errorMessage}`);
    console.log('='.repeat(80));

    // Send email via Resend
    const adminEmail = 'development@comparethecloud.net';
    const emailResult = await sendEmail(adminEmail, subject, htmlContent);

    if (!emailResult.success) {
      console.error('[send-admin-alert] Email send failed:', emailResult.error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: emailResult.error,
          logged: true 
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`✅ Email sent successfully to ${adminEmail}:`, emailResult.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        emailId: emailResult.id,
        recipient: adminEmail
      }),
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
