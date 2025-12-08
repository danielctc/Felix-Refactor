/**
 * Centralized timeout configuration for report generation
 * All timeout values in milliseconds
 */

export const REPORT_TIMEOUTS = {
  /** Edge function timeout (5 minutes) */
  EDGE_FUNCTION_MS: 5 * 60 * 1000,
  
  /** Client-side overall timeout (10 minutes) - must be longer than edge function */
  CLIENT_OVERALL_MS: 10 * 60 * 1000,
  
  /** Polling interval for async reports */
  POLL_INTERVAL_MS: 5000,
  
  /** Maximum polling attempts (20 minutes total at 5s intervals) */
  MAX_POLL_ATTEMPTS: 240,
  
  /** Warning toast timeout (3 minutes) */
  WARNING_TOAST_MS: 3 * 60 * 1000,
} as const;

/** Duration strings for user-facing messages */
export const REPORT_TIME_ESTIMATES = {
  brief: '30-90 seconds',
  balanced: '1-3 minutes', 
  comprehensive: '2-5 minutes',
} as const;
