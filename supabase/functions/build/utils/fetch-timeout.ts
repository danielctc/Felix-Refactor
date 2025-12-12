/**
 * Fetch with timeout and smart retry logic
 * Handles API calls with configurable timeouts and exponential backoff
 */

/// <reference path="../../types/index.d.ts" />

import { DEFAULT_FETCH_TIMEOUT_MS } from '../config.ts';

// Use globalThis types for Deno environment
type FetchOptions = Parameters<typeof fetch>[1];

// Helper to create a delay promise (Deno-compatible)
const delay = (ms: number): Promise<void> => new Promise((res) => { setTimeout(() => res(), ms); });

/**
 * Smart retry logic helper - determines if an error should trigger a retry
 */
export function shouldRetryError(
  statusCode: number | null,
  isTimeout: boolean,
  attempt: number,
  maxRetries: number
): boolean {
  // Don't retry on last attempt
  if (attempt > maxRetries) return false;
  
  // Retry timeouts once with extended timeout
  if (isTimeout && attempt === 1) return true;
  
  // No status code means network error - retry
  if (!statusCode) return true;
  
  // Retry 5xx errors (server errors)
  if (statusCode >= 500 && statusCode < 600) return true;
  
  // Retry 429 (rate limit)
  if (statusCode === 429) return true;
  
  // Don't retry 4xx errors (client errors)
  if (statusCode >= 400 && statusCode < 500) return false;
  
  return false;
}

/**
 * Calculate backoff time based on error type
 */
export function getBackoffMs(
  statusCode: number | null,
  isTimeout: boolean,
  attempt: number
): number {
  // Rate limit - wait longer (60 seconds)
  if (statusCode === 429) return 60000;
  
  // Timeout - double the timeout for next attempt
  if (isTimeout && attempt === 1) return 2000;
  
  // Server errors - exponential backoff (max 10 seconds)
  return Math.min(1000 * Math.pow(2, attempt - 1), 10000);
}

/**
 * Timeout wrapper for API calls with smart retry logic
 */
export async function fetchWithTimeout(
  url: string,
  options: FetchOptions,
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
  requestId: string = 'unknown',
  retries: number = 2
): Promise<Response> {
  let lastError: Error | null = null;
  let lastStatusCode: number | null = null;
  let currentTimeout = timeoutMs;
  
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), currentTimeout);
      
      console.log(`[${requestId}] 🚀 API call attempt ${attempt}/${retries + 1} (timeout: ${currentTimeout / 1000}s)`);
      
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      // Check if response indicates an error
      if (!response.ok) {
        const statusCode = response.status;
        lastStatusCode = statusCode;
        
        // Try to get error details from response
        let errorMessage = `HTTP ${statusCode}`;
        try {
          const errorBody = await response.text();
          const truncatedError = errorBody.substring(0, 200);
          errorMessage = `HTTP ${statusCode}: ${truncatedError}`;
        } catch (e) {
          // Ignore error reading body
        }
        
        console.error(`[${requestId}] ❌ API returned error status ${statusCode} on attempt ${attempt}/${retries + 1}`);
        
        // Determine if we should retry
        if (shouldRetryError(statusCode, false, attempt, retries)) {
          const backoffMs = getBackoffMs(statusCode, false, attempt);
          const reason = statusCode === 429 ? 'Rate limit' : 
                        statusCode >= 500 ? 'Server error' : 'Error';
          console.log(`[${requestId}] ⏳ ${reason} - Retrying in ${backoffMs / 1000}s...`);
          await delay(backoffMs);
          continue;
        } else {
          // Don't retry - throw immediately
          throw new Error(errorMessage);
        }
      }
      
      console.log(`[${requestId}] ✅ API call successful (status ${response.status}, attempt ${attempt})`);
      return response;
      
    } catch (error) {
      const err = error as Error;
      const isTimeout = err.name === 'AbortError' || err.message?.includes('aborted');
      const isNetworkError = err.message?.includes('fetch') || err.message?.includes('network');
      const errorType = isTimeout ? 'TIMEOUT' : isNetworkError ? 'NETWORK_ERROR' : 'ERROR';
      
      console.error(`[${requestId}] ❌ API ${errorType} on attempt ${attempt}/${retries + 1}:`, err.message);
      lastError = err;
      
      // Check if we should retry
      if (shouldRetryError(lastStatusCode, isTimeout, attempt, retries)) {
        const backoffMs = getBackoffMs(lastStatusCode, isTimeout, attempt);
        
        // Extend timeout for next attempt if this was a timeout
        if (isTimeout && attempt === 1) {
          currentTimeout = timeoutMs * 2;
          console.log(`[${requestId}] ⏰ Timeout detected - extending timeout to ${currentTimeout / 1000}s for next attempt`);
        }
        
        console.log(`[${requestId}] ⏳ ${errorType} - Retrying in ${backoffMs / 1000}s...`);
        await delay(backoffMs);
      } else if (attempt <= retries) {
        // This shouldn't happen with our logic, but handle it anyway
        const backoffMs = getBackoffMs(lastStatusCode, isTimeout, attempt);
        console.log(`[${requestId}] ⏳ Retrying in ${backoffMs / 1000}s...`);
        await delay(backoffMs);
      }
    }
  }
  
  // All retries exhausted
  const statusInfo = lastStatusCode ? ` (HTTP ${lastStatusCode})` : '';
  throw new Error(`API call failed after ${retries + 1} attempts${statusInfo}: ${lastError?.message || 'Unknown error'}`);
}
