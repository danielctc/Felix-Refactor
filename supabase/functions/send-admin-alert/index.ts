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

    // Log the alert (email integration to be added later with proper Resend setup)
    console.log('='.repeat(80));
    console.log('⚠️  ADMIN ALERT: Report Generation Failed');
    console.log('='.repeat(80));
    console.log(`Report Title: ${reportTitle}`);
    console.log(`Report Slug: ${reportSlug}`);
    console.log(`Report Type: ${reportType || 'N/A'}`);
    console.log(`User: ${userName || userEmail}`);
    console.log(`User Email: ${userEmail}`);
    console.log(`Request ID: ${requestId || 'N/A'}`);
    console.log(`Error: ${errorMessage}`);
    console.log('='.repeat(80));
    console.log(`📧 Email would be sent to: success@disruptive.live`);
    console.log('='.repeat(80));

    return new Response(
      JSON.stringify({ 
        success: true, 
        note: 'Admin alert logged (email integration pending)' 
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
