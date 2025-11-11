// Retry helper with exponential backoff for edge functions

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  shouldRetry?: (error: any) => boolean;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 5,
  initialDelayMs: 100,
  maxDelayMs: 5000,
  shouldRetry: (error: any) => {
    // Retry on transient errors
    if (error?.status) {
      const status = error.status;
      // Retry on rate limits and server errors
      return status === 429 || status === 502 || status === 503 || status === 504;
    }
    // Retry on network errors
    if (error?.name === 'TypeError' || error?.message?.includes('fetch')) {
      return true;
    }
    return false;
  }
};

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: any;
  
  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry if this is the last attempt
      if (attempt === opts.maxRetries) {
        break;
      }
      
      // Check if we should retry this error
      if (!opts.shouldRetry(error)) {
        throw error;
      }
      
      // Calculate delay with exponential backoff
      const delayMs = Math.min(
        opts.initialDelayMs * Math.pow(2, attempt),
        opts.maxDelayMs
      );
      
      console.log(`Retry attempt ${attempt + 1}/${opts.maxRetries} after ${delayMs}ms`);
      await delay(delayMs);
    }
  }
  
  throw lastError;
}
