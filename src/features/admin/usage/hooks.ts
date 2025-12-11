import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

type TierLimit = Tables<"tier_limits">;
type UsageAlert = Tables<"usage_alerts">;

export function useTierLimits() {
  return useQuery({
    queryKey: ["tier-limits"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tier_limits")
        .select("*")
        .order("monthly_credits");
      
      if (error) throw error;
      return data as TierLimit[];
    },
  });
}

export function useUpdateTierLimit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & TablesUpdate<"tier_limits">) => {
      const { data, error } = await supabase
        .from("tier_limits")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tier-limits"] });
      toast({ title: "Tier limits updated" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to update tier limits", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });
}

export function useUsageAlerts() {
  return useQuery({
    queryKey: ["usage-alerts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("usage_alerts")
        .select("*")
        .order("threshold_percent");
      
      if (error) throw error;
      return data as UsageAlert[];
    },
  });
}

export function useUpdateUsageAlert() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & TablesUpdate<"usage_alerts">) => {
      const { data, error } = await supabase
        .from("usage_alerts")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usage-alerts"] });
      toast({ title: "Alert settings updated" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to update alert settings", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });
}

export interface UsageStats {
  totalUsers: number;
  activeUsers: number;
  totalCreditsUsed: number;
  reportsByType: { report_type: string; count: number }[];
  usageByDay: { date: string; credits: number }[];
  topUsers: { user_id: string; email: string; credits_used: number }[];
  tierDistribution: { tier: string; count: number }[];
}

export function useUsageStats(days: number = 30) {
  return useQuery({
    queryKey: ["usage-stats", days],
    queryFn: async (): Promise<UsageStats> => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // Fetch actual reports from the report table
      const { data: reports, error: reportsError } = await supabase
        .from("report")
        .select("user_id, report_type, credits_used, created_at")
        .gte("created_at", startDate.toISOString());
      
      if (reportsError) throw reportsError;

      // Fetch user profiles for email and tier info
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("user_id, email, subscription_tier");
      
      if (profilesError) throw profilesError;

      // Fetch user tokens
      const { data: tokens, error: tokensError } = await supabase
        .from("user_tokens")
        .select("user_id, tokens_remaining");
      
      if (tokensError) throw tokensError;

      // Calculate stats from actual reports
      const userCredits = new Map<string, number>();
      const reportTypes = new Map<string, number>();
      const dailyUsage = new Map<string, number>();
      
      for (const report of reports || []) {
        // User credits
        if (report.user_id) {
          const credits = report.credits_used || 1;
          userCredits.set(report.user_id, (userCredits.get(report.user_id) || 0) + credits);
        }
        
        // Report types
        const type = report.report_type || 'unknown';
        reportTypes.set(type, (reportTypes.get(type) || 0) + 1);
        
        // Daily usage
        if (report.created_at) {
          const date = new Date(report.created_at).toISOString().split('T')[0];
          const credits = report.credits_used || 1;
          dailyUsage.set(date, (dailyUsage.get(date) || 0) + credits);
        }
      }

      // Email lookup
      const emailMap = new Map(profiles?.map(p => [p.user_id, p.email]) || []);
      
      // Tier distribution
      const tiers = new Map<string, number>();
      for (const profile of profiles || []) {
        const tier = profile.subscription_tier || 'free';
        tiers.set(tier, (tiers.get(tier) || 0) + 1);
      }

      // Top users
      const topUsers = Array.from(userCredits.entries())
        .map(([user_id, credits_used]) => ({
          user_id,
          email: emailMap.get(user_id) || 'Unknown',
          credits_used
        }))
        .sort((a, b) => b.credits_used - a.credits_used)
        .slice(0, 10);

      // Usage by day (fill gaps)
      const usageByDay: { date: string; credits: number }[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        usageByDay.push({ date: dateStr, credits: dailyUsage.get(dateStr) || 0 });
      }

      return {
        totalUsers: profiles?.length || 0,
        activeUsers: tokens?.filter(t => t.tokens_remaining > 0).length || 0,
        totalCreditsUsed: Array.from(userCredits.values()).reduce((a, b) => a + b, 0),
        reportsByType: Array.from(reportTypes.entries()).map(([report_type, count]) => ({ report_type, count })),
        usageByDay,
        topUsers,
        tierDistribution: Array.from(tiers.entries()).map(([tier, count]) => ({ tier, count })),
      };
    },
  });
}

export function useUserUsageDetails(userId: string) {
  return useQuery({
    queryKey: ["user-usage", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("usage_logs")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
}
