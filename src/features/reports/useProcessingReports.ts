import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ProcessingReport {
  slug: string;
  processing_status: string | null;
  processing_error: string | null;
  created_at: string | null;
  updated_at: string | null;
  owner_email?: string | null;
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

// Check if user is admin
const checkIsAdmin = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .in('role', ['admin', 'superadmin'])
    .limit(1);

  return (data?.length ?? 0) > 0;
};

const fetchProcessingReports = async (): Promise<{ reports: ProcessingReport[]; isAdmin: boolean }> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { reports: [], isAdmin: false };

  const isAdmin = await checkIsAdmin();

  if (isAdmin) {
    // Admins see ALL failed AND processing reports across all users
    const { data, error } = await supabase
      .from('dashboard')
      .select('slug, processing_status, processing_error, created_at, updated_at, c1_response, owner_id')
      .in('processing_status', ['failed', 'processing'])
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[useProcessingReports] Error fetching admin reports:', error);
      throw error;
    }

    // Get owner emails for admin view
    const ownerIds = [...new Set((data || []).map(r => r.owner_id).filter(Boolean))];
    let emailMap: Record<string, string> = {};
    
    if (ownerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email')
        .in('id', ownerIds);
      
      emailMap = (profiles || []).reduce((acc, p) => {
        acc[p.id] = p.email || 'Unknown';
        return acc;
      }, {} as Record<string, string>);
    }

    return {
      reports: (data || []).map(row => ({
        slug: row.slug,
        processing_status: row.processing_status,
        processing_error: row.processing_error,
        created_at: row.created_at,
        updated_at: row.updated_at,
        owner_email: row.owner_id ? emailMap[row.owner_id] : null,
        c1_response: row.c1_response as ProcessingReport['c1_response'],
      })),
      isAdmin: true,
    };
  } else {
    // Regular users only see their OWN processing reports (not failed)
    const { data, error } = await supabase
      .from('dashboard')
      .select('slug, processing_status, processing_error, created_at, updated_at, c1_response, owner_id')
      .eq('processing_status', 'processing')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('[useProcessingReports] Error fetching user reports:', error);
      throw error;
    }

    return {
      reports: (data || []).map(row => ({
        slug: row.slug,
        processing_status: row.processing_status,
        processing_error: row.processing_error,
        created_at: row.created_at,
        updated_at: row.updated_at,
        c1_response: row.c1_response as ProcessingReport['c1_response'],
      })),
      isAdmin: false,
    };
  }
};

export const useProcessingReports = () =>
  useQuery<{ reports: ProcessingReport[]; isAdmin: boolean }, Error>({
    queryKey: ["processing-reports"],
    queryFn: fetchProcessingReports,
    refetchInterval: 10000,
    staleTime: 5000,
  });

// Delete a single failed report (admins can delete any, users only their own)
const deleteFailedReport = async ({ slug, isAdmin }: { slug: string; isAdmin: boolean }): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Delete from report_progress first (if exists)
  await supabase
    .from('report_progress')
    .delete()
    .eq('slug', slug);

  // Delete from dashboard - admins can delete any, users only their own
  let query = supabase
    .from('dashboard')
    .delete()
    .eq('slug', slug);
  
  // Only filter by owner_id for non-admin users
  if (!isAdmin) {
    query = query.eq('owner_id', user.id);
  }

  const { error } = await query;

  if (error) {
    console.error('[deleteFailedReport] Error:', error);
    throw error;
  }
};

// Delete multiple failed reports (admins can delete any, users only their own)
const deleteAllFailedReports = async ({ slugs, isAdmin }: { slugs: string[]; isAdmin: boolean }): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Delete from report_progress
  await supabase
    .from('report_progress')
    .delete()
    .in('slug', slugs);

  // Delete from dashboard - admins can delete any, users only their own
  let query = supabase
    .from('dashboard')
    .delete()
    .in('slug', slugs);
  
  // Only filter by owner_id for non-admin users
  if (!isAdmin) {
    query = query.eq('owner_id', user.id);
  }

  const { error } = await query;

  if (error) {
    console.error('[deleteAllFailedReports] Error:', error);
    throw error;
  }
};

export const useDeleteFailedReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteFailedReport,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["processing-reports"] });
      toast.success("Report deleted");
    },
    onError: (error) => {
      console.error('[useDeleteFailedReport] Error:', error);
      toast.error("Failed to delete report");
    },
  });
};

export const useDeleteAllFailedReports = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteAllFailedReports,
    onSuccess: (_, { slugs }) => {
      queryClient.invalidateQueries({ queryKey: ["processing-reports"] });
      toast.success(`Deleted ${slugs.length} failed report${slugs.length > 1 ? 's' : ''}`);
    },
    onError: (error) => {
      console.error('[useDeleteAllFailedReports] Error:', error);
      toast.error("Failed to delete reports");
    },
  });
};
