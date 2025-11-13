import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const TIMEOUT_MINUTES = 15;

interface StuckReport {
  slug: string;
  started_at: string;
  stage: string;
  progress: number;
  report_title: string;
  report_user_id: string;
  user_email: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('🔍 Scanning for stuck reports...');

    // Find reports stuck in processing for > TIMEOUT_MINUTES
    const timeoutThreshold = new Date(Date.now() - TIMEOUT_MINUTES * 60 * 1000).toISOString();

    const { data: stuckReports, error: queryError } = await supabase
      .from('report_progress')
      .select(`
        slug,
        started_at,
        stage,
        progress,
        report:report!inner(
          title,
          user_id,
          user:user_profiles!inner(email)
        )
      `)
      .neq('stage', 'complete')
      .lt('started_at', timeoutThreshold);

    if (queryError) {
      console.error('Error querying stuck reports:', queryError);
      throw queryError;
    }

    const stuck = (stuckReports || []) as any[];
    console.log(`Found ${stuck.length} stuck reports`);

    if (stuck.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No stuck reports found', count: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Process each stuck report
    const results = await Promise.all(
      stuck.map(async (item) => {
        const slug = item.slug;
        const reportTitle = item.report?.title || 'Unknown Report';
        const userId = item.report?.user_id;
        const userEmail = item.report?.user?.email || 'unknown@example.com';

        console.log(`⚠️ Marking report as failed: ${slug} (stuck for ${TIMEOUT_MINUTES}+ minutes)`);

        try {
          // Update report status to failed
          const { error: reportError } = await supabase
            .from('report')
            .update({
              status: 'failed',
              error_message: `Report generation timed out after ${TIMEOUT_MINUTES} minutes. Please try regenerating this report.`,
              updated_at: new Date().toISOString(),
            })
            .eq('slug', slug);

          if (reportError) {
            console.error(`Error updating report ${slug}:`, reportError);
            throw reportError;
          }

          // Update dashboard status if exists
          const { error: dashError } = await supabase
            .from('dashboard')
            .update({
              processing_status: 'failed',
              processing_error: `Report generation timed out after ${TIMEOUT_MINUTES} minutes`,
              updated_at: new Date().toISOString(),
            })
            .eq('slug', slug);

          if (dashError) {
            console.error(`Error updating dashboard ${slug}:`, dashError);
          }

          // Delete from progress table
          const { error: deleteError } = await supabase
            .from('report_progress')
            .delete()
            .eq('slug', slug);

          if (deleteError) {
            console.error(`Error deleting progress ${slug}:`, deleteError);
          }

          // Send admin alert
          const alertPayload = {
            reportSlug: slug,
            reportTitle: reportTitle,
            reportType: 'unknown',
            error: `Report generation timed out after ${TIMEOUT_MINUTES} minutes`,
            requestId: 'timeout-detection',
            userName: userEmail,
            userEmail: userEmail,
          };

          const { error: alertError } = await supabase.functions.invoke('send-admin-alert', {
            body: alertPayload,
          });

          if (alertError) {
            console.error(`Error sending admin alert for ${slug}:`, alertError);
          }

          // Send user notification
          if (userId) {
            const { error: notifError } = await supabase.functions.invoke('send-report-notification', {
              body: {
                reportSlug: slug,
                userId: userId,
                status: 'failed',
                error: `Report generation timed out after ${TIMEOUT_MINUTES} minutes. Please try again.`,
              },
            });

            if (notifError) {
              console.error(`Error sending user notification for ${slug}:`, notifError);
            }
          }

          return {
            slug,
            success: true,
            reportTitle,
          };
        } catch (error) {
          console.error(`Failed to process stuck report ${slug}:`, error);
          return {
            slug,
            success: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      })
    );

    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.filter((r) => !r.success).length;

    console.log(`✅ Processed ${successCount} stuck reports, ${failureCount} failures`);

    return new Response(
      JSON.stringify({
        message: 'Stuck report detection completed',
        processed: results.length,
        success: successCount,
        failures: failureCount,
        details: results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('Fatal error in detect-stuck-reports:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
