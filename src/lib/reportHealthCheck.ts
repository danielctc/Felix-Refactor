import { supabase } from "@/integrations/supabase/client";

export interface SystemHealthCheck {
  isHealthy: boolean;
  message: string;
  details?: {
    stuckReportsCount?: number;
    stuckSlugs?: string[];
  };
}

/**
 * Check if the report generation system is healthy.
 * Detects stuck reports (processing/validating for >15 minutes).
 */
export async function checkReportSystemHealth(): Promise<SystemHealthCheck> {
  try {
    // Check for reports stuck in processing/validating state
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    
    const { data: stuckReports, error } = await supabase
      .from('dashboard')
      .select('slug, processing_status, updated_at')
      .in('processing_status', ['processing', 'validating', 'queued'])
      .lt('updated_at', fifteenMinutesAgo);
    
    if (error) {
      console.error('[HealthCheck] Error checking system health:', error);
      return {
        isHealthy: false,
        message: 'Unable to verify system health. Please try again in a moment.',
      };
    }
    
    if (stuckReports && stuckReports.length > 0) {
      console.warn(`[HealthCheck] System unhealthy: ${stuckReports.length} stuck reports detected`);
      console.warn('[HealthCheck] Stuck report slugs:', stuckReports.map(r => r.slug));
      
      return {
        isHealthy: false,
        message: 'The report generation system is currently experiencing issues. Our team has been notified. Please try again in a few minutes.',
        details: {
          stuckReportsCount: stuckReports.length,
          stuckSlugs: stuckReports.map(r => r.slug),
        },
      };
    }
    
    console.log('[HealthCheck] System healthy - no stuck reports detected');
    return { 
      isHealthy: true, 
      message: 'System operational' 
    };
    
  } catch (error) {
    console.error('[HealthCheck] Exception during health check:', error);
    return { 
      isHealthy: false, 
      message: 'System health check failed. Please try again later.' 
    };
  }
}

/**
 * Get detailed system metrics for admin dashboard
 */
export async function getSystemHealthMetrics() {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  
  // Get stuck reports
  const { data: stuckReports, error: stuckError } = await supabase
    .from('dashboard')
    .select('slug, processing_status, updated_at, processing_error')
    .in('processing_status', ['processing', 'validating', 'queued'])
    .lt('updated_at', fifteenMinutesAgo);
  
  // Get recent failed reports
  const { data: failedReports, error: failedError } = await supabase
    .from('dashboard')
    .select('slug, processing_error, updated_at')
    .eq('processing_status', 'failed')
    .gte('updated_at', twentyFourHoursAgo)
    .order('updated_at', { ascending: false })
    .limit(10);
  
  // Get queue statistics
  const { data: queueStats, error: queueError } = await supabase
    .rpc('get_queue_statistics');
  
  // Categorize recent failures by error type
  const failuresByCategory = (failedReports || []).reduce((acc, failure) => {
    const error = failure.processing_error || 'Unknown';
    const match = error.match(/^\[([A-Z_]+)\]/);
    const category = match ? match[1] : 'UNCATEGORIZED';
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    stuckReports: stuckError ? [] : stuckReports,
    failedReports: failedError ? [] : failedReports,
    failuresByCategory,
    queueStats: queueError ? null : queueStats,
    errors: {
      stuck: stuckError,
      failed: failedError,
      queue: queueError,
    },
  };
}

/**
 * Test edge function connectivity
 */
export async function testEdgeFunctionConnectivity(): Promise<{
  isConnected: boolean;
  latencyMs: number | null;
  error: string | null;
}> {
  const startTime = Date.now();
  
  try {
    // Simple ping to check if edge functions are reachable
    const { error } = await supabase.functions.invoke('test-tool', {
      body: { toolId: 'health-check-ping' }
    });
    
    const latencyMs = Date.now() - startTime;
    
    // We expect an error since 'health-check-ping' doesn't exist,
    // but if we get a response, the connection works
    return {
      isConnected: true,
      latencyMs,
      error: error?.message || null,
    };
  } catch (err) {
    return {
      isConnected: false,
      latencyMs: null,
      error: err instanceof Error ? err.message : 'Connection failed',
    };
  }
}
