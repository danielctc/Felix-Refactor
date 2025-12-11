import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProcessingReport {
  slug: string;
  processing_status: string | null;
  processing_error: string | null;
  created_at: string | null;
  updated_at: string | null;
  c1_response: {
    title?: string;
    subject?: string;
    status?: string;
    error?: string;
    is_timeout?: boolean;
    duration_seconds?: number;
  } | null;
}

// Parse error category from error message
export function parseErrorCategory(errorMessage: string | null): string {
  if (!errorMessage) return 'UNKNOWN';
  
  const categoryMatch = errorMessage.match(/^\[([A-Z_]+)\]/);
  return categoryMatch ? categoryMatch[1] : 'UNKNOWN';
}

// Get user-friendly error message
export function getUserFriendlyError(errorMessage: string | null): string {
  if (!errorMessage) return 'An unknown error occurred';
  
  // Remove the category prefix if present
  return errorMessage.replace(/^\[[A-Z_]+\]\s*/, '');
}

// Check if error is retryable
export function isRetryableError(category: string): boolean {
  const retryableCategories = ['TIMEOUT', 'RATE_LIMIT', 'NETWORK_ERROR', 'PARSE_ERROR', 'API_ERROR', 'UNKNOWN'];
  return retryableCategories.includes(category);
}

// Get error category color
export function getErrorCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    'TIMEOUT': 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',
    'RATE_LIMIT': 'text-orange-600 bg-orange-100 dark:bg-orange-900/30',
    'API_ERROR': 'text-red-600 bg-red-100 dark:bg-red-900/30',
    'AUTH_ERROR': 'text-red-700 bg-red-200 dark:bg-red-900/40',
    'NETWORK_ERROR': 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
    'PARSE_ERROR': 'text-cyan-600 bg-cyan-100 dark:bg-cyan-900/30',
    'VALIDATION_ERROR': 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
    'CREDITS_EXHAUSTED': 'text-pink-600 bg-pink-100 dark:bg-pink-900/30',
    'NOT_FOUND': 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30',
    'UNKNOWN': 'text-gray-600 bg-gray-100 dark:bg-gray-900/30',
  };
  return colors[category] || colors['UNKNOWN'];
}

const fetchProcessingReports = async (): Promise<ProcessingReport[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  // Fetch dashboard entries that are processing or failed (not completed)
  const { data, error } = await supabase
    .from('dashboard')
    .select('slug, processing_status, processing_error, created_at, updated_at, c1_response, owner_id')
    .or(`processing_status.eq.processing,processing_status.eq.failed`)
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('[useProcessingReports] Error fetching:', error);
    throw error;
  }

  return (data || []).map(row => ({
    slug: row.slug,
    processing_status: row.processing_status,
    processing_error: row.processing_error,
    created_at: row.created_at,
    updated_at: row.updated_at,
    c1_response: row.c1_response as ProcessingReport['c1_response'],
  }));
};

export const useProcessingReports = () =>
  useQuery<ProcessingReport[], Error>({
    queryKey: ["processing-reports"],
    queryFn: fetchProcessingReports,
    refetchInterval: 10000, // Refetch every 10 seconds to catch status changes
    staleTime: 5000,
  });
