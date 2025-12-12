/**
 * Dashboard database operations
 * Handles dashboard record management (create, update, fail marking)
 */

import { createClient } from "@supabase/supabase-js";

/**
 * Mark a dashboard as failed with error message
 */
export async function markDashboardFailed(
  client: ReturnType<typeof createClient>,
  slug: string,
  message: string,
  requestId?: string,
  userEmail?: string,
  reportTitle?: string,
  reportType?: string,
) {
  const logPrefix = requestId ? `[${requestId}] ` : "";
  const { error } = await client
    .from("dashboard")
    // @ts-ignore - Deno type inference issue with Supabase client update types
    .update({
      processing_status: 'failed',
      processing_error: message,
    })
    .eq("slug", slug);

  if (error) {
    console.error(`${logPrefix}Failed to mark dashboard ${slug} as failed:`, error);
  } else {
    console.log(`${logPrefix}Marked dashboard ${slug} as failed: ${message}`);
  }

  // Send admin alert email for all failures
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      
      await adminClient.functions.invoke('send-admin-alert', {
        body: {
          alertType: 'report_failed',
          reportSlug: slug,
          userEmail: userEmail || 'unknown@example.com',
          reportTitle: reportTitle || slug,
          errorMessage: message,
          reportType: reportType || 'unknown',
          requestId: requestId,
        }
      });
      console.log(`${logPrefix}Admin alert email sent for failed report: ${slug}`);
    }
  } catch (alertError) {
    console.error(`${logPrefix}Failed to send admin alert email:`, alertError);
  }
}
