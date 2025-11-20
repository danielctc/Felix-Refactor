export type ErrorCategory = 
  | 'TIMEOUT'
  | 'RATE_LIMIT'
  | 'API_ERROR'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'DATABASE_ERROR'
  | 'UNKNOWN';

export interface CategorizedError {
  category: ErrorCategory;
  severity: 'low' | 'medium' | 'high' | 'critical';
  isRetryable: boolean;
  suggestedAction: string;
  userMessage: string;
}

export function categorizeError(error: Error | unknown): CategorizedError {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorName = error instanceof Error ? error.name : '';

  // Timeout errors
  if (errorName === 'AbortError' || errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
    return {
      category: 'TIMEOUT',
      severity: 'medium',
      isRetryable: true,
      suggestedAction: 'Retry with extended timeout',
      userMessage: 'The request took too long to complete. Please try again.',
    };
  }

  // Rate limiting
  if (errorMessage.includes('429') || errorMessage.includes('rate limit') || errorMessage.includes('too many requests')) {
    return {
      category: 'RATE_LIMIT',
      severity: 'medium',
      isRetryable: true,
      suggestedAction: 'Wait and retry with backoff',
      userMessage: 'Too many requests. Please wait a moment and try again.',
    };
  }

  // API errors
  if (errorMessage.includes('API error') || errorMessage.includes('HTTP 5')) {
    return {
      category: 'API_ERROR',
      severity: 'high',
      isRetryable: true,
      suggestedAction: 'Retry with exponential backoff',
      userMessage: 'A temporary service issue occurred. Please try again.',
    };
  }

  // Validation errors
  if (errorMessage.includes('validation') || errorMessage.includes('invalid') || errorMessage.includes('schema')) {
    return {
      category: 'VALIDATION_ERROR',
      severity: 'low',
      isRetryable: false,
      suggestedAction: 'Check input data and request format',
      userMessage: 'The request data is invalid. Please check your input and try again.',
    };
  }

  // Network errors
  if (errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('connection')) {
    return {
      category: 'NETWORK_ERROR',
      severity: 'medium',
      isRetryable: true,
      suggestedAction: 'Retry request',
      userMessage: 'A network error occurred. Please check your connection and try again.',
    };
  }

  // Database errors
  if (errorMessage.includes('database') || errorMessage.includes('postgres') || errorMessage.includes('supabase')) {
    return {
      category: 'DATABASE_ERROR',
      severity: 'critical',
      isRetryable: true,
      suggestedAction: 'Check database connection and retry',
      userMessage: 'A database error occurred. Our team has been notified.',
    };
  }

  // Unknown errors
  return {
    category: 'UNKNOWN',
    severity: 'high',
    isRetryable: false,
    suggestedAction: 'Manual investigation required',
    userMessage: 'An unexpected error occurred. Please try again or contact support.',
  };
}

export function formatErrorForLogging(error: Error | unknown): Record<string, any> {
  const categorized = categorizeError(error);
  
  return {
    category: categorized.category,
    severity: categorized.severity,
    isRetryable: categorized.isRetryable,
    suggestedAction: categorized.suggestedAction,
    originalMessage: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : null,
  };
}
