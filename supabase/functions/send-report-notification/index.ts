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

    const reportUrl = `${Deno.env.get('SUPABASE_URL')?.replace('/functions/v1', '')}/d/${reportSlug}`;
    
    // Log the notification (email integration to be added later with proper Resend setup)
    console.log('='.repeat(80));
    console.log('✅ User Notification: Report Ready');
    console.log('='.repeat(80));
    console.log(`Report Title: ${reportTitle}`);
    console.log(`Report Type: ${reportType || 'N/A'}`);
    console.log(`Report URL: ${reportUrl}`);
    console.log(`User Email: ${userEmail}`);
    console.log('='.repeat(80));
    console.log(`📧 Email would be sent to: ${userEmail}`);
    console.log(`Subject: "Your ${reportTitle} is Ready! 📊"`);
    console.log('='.repeat(80));

    return new Response(
      JSON.stringify({ 
        success: true, 
        note: 'User notification logged (email integration pending)' 
      }),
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
