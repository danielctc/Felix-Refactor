// Retry helper with exponential backoff for frontend operations

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  timeoutMs?: number;
  shouldRetry?: (error: any) => boolean;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelayMs: 100,
  maxDelayMs: 1600,
  timeoutMs: 10000,
  shouldRetry: (error: any) => {
    // Retry on transient errors
    if (error?.code) {
      // Supabase error codes that are retriable
      const retriableCodes = ['PGRST301', 'PGRST504', '08000', '08003', '08006'];
      if (retriableCodes.includes(error.code)) {
        return true;
      }
    }
    
    if (error?.status) {
      const status = error.status;
      // Retry on rate limits and server errors
      return status === 429 || status === 502 || status === 503 || status === 504;
    }
    
    // Retry on network errors
    if (error?.name === 'TypeError' || error?.message?.includes('fetch') || error?.message?.includes('network')) {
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
  const startTime = Date.now();
  
  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      // Check if we've exceeded the total timeout
      if (Date.now() - startTime > opts.timeoutMs) {
        throw new Error(`Operation timed out after ${opts.timeoutMs}ms`);
      }
      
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
      
      console.log(`[Retry] Attempt ${attempt + 1}/${opts.maxRetries + 1} failed, retrying after ${delayMs}ms`);
      await delay(delayMs);
    }
  }
  
  throw lastError;
}

// Request deduplication helper
class RequestCache {
  private cache = new Map<string, Promise<any>>();
  private readonly ttlMs: number;

  constructor(ttlMs: number = 5000) {
    this.ttlMs = ttlMs;
  }

  async get<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.cache.get(key);
    if (existing) {
      console.log(`[Cache] Using cached request for key: ${key}`);
      return existing;
    }

    console.log(`[Cache] Creating new request for key: ${key}`);
    const promise = fn();
    this.cache.set(key, promise);

    // Clean up after completion or TTL
    promise
      .finally(() => {
        setTimeout(() => {
          if (this.cache.get(key) === promise) {
            console.log(`[Cache] Clearing cache for key: ${key}`);
            this.cache.delete(key);
          }
        }, this.ttlMs);
      });

    return promise;
  }

  clear(key?: string) {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }
}

export const requestCache = new RequestCache();
