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

    // Query report_progress for stuck reports
    const { data: progressReports, error: progressError } = await supabase
      .from('report_progress')
      .select('slug, started_at, stage, progress, updated_at')
      .neq('stage', 'complete')
      .lt('updated_at', timeoutThreshold);

    if (progressError) {
      console.error('Error querying stuck progress:', progressError);
      throw progressError;
    }

    // Also check dashboards stuck in processing
    const { data: stuckDashboards, error: dashError } = await supabase
      .from('dashboard')
      .select('slug, updated_at, processing_status')
      .eq('processing_status', 'processing')
      .lt('updated_at', timeoutThreshold);

    if (dashError) {
      console.error('Error querying stuck dashboards:', dashError);
      throw dashError;
    }

    // Combine unique slugs from both sources
    const progressSlugs = new Set((progressReports || []).map(r => r.slug));
    const dashSlugs = new Set((stuckDashboards || []).map(d => d.slug));
    const allStuckSlugs = [...new Set([...progressSlugs, ...dashSlugs])];

    console.log(`Found ${allStuckSlugs.length} stuck reports (${progressSlugs.size} from progress, ${dashSlugs.size} from dashboard)`);

    if (allStuckSlugs.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No stuck reports found', count: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch report details for all stuck slugs
    const { data: reports, error: reportsError } = await supabase
      .from('report')
      .select('slug, title, user_id')
      .in('slug', allStuckSlugs);

    if (reportsError) {
      console.error('Error fetching report details:', reportsError);
    }

    // Create a map of slug to report details
    const reportMap = new Map((reports || []).map(r => [r.slug, r]));

    // Fetch user emails for all user IDs
    const userIds = [...new Set((reports || []).map(r => r.user_id).filter(Boolean))];
    const { data: profiles, error: profilesError } = await supabase
      .from('user_profiles')
      .select('user_id, email')
      .in('user_id', userIds);

    if (profilesError) {
      console.error('Error fetching user profiles:', profilesError);
    }

    // Create a map of user_id to email
    const userMap = new Map((profiles || []).map(p => [p.user_id, p.email]));

    // Process each stuck report
    const results = await Promise.all(
      allStuckSlugs.map(async (slug) => {
        const report = reportMap.get(slug);
        const reportTitle = report?.title || 'Unknown Report';
        const userId = report?.user_id;
        const userEmail = userId ? (userMap.get(userId) || 'unknown@example.com') : 'unknown@example.com';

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
