import { useQuery } from "@tanstack/react-query";
import { getSupabaseClient } from "@/lib/supabase-safe";

export function useSocialIntelligence(subject: string) {
  return useQuery({
    queryKey: ["social-intelligence", subject],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return { sentimentData: { positive: 0, neutral: 0, negative: 0, totalPosts: 0, topDiscussions: [] }, communityData: null };

      // Fetch sentiment data
      const { data: sentimentData, error: sentimentError } = await supabase
        .from("social_sentiment")
        .select("*")
        .eq("subject", subject)
        .order("posted_at", { ascending: false })
        .limit(50);

      if (sentimentError) throw sentimentError;

      // Fetch community activity
      const { data: activityData, error: activityError } = await supabase
        .from("community_activity")
        .select("*")
        .eq("subject", subject)
        .order("updated_at", { ascending: false })
        .limit(1);

      if (activityError) throw activityError;

      // Process sentiment data
      const positive = sentimentData?.filter(s => s.sentiment === "positive").length || 0;
      const neutral = sentimentData?.filter(s => s.sentiment === "neutral").length || 0;
      const negative = sentimentData?.filter(s => s.sentiment === "negative").length || 0;

      return {
        sentimentData: {
          positive,
          neutral,
          negative,
          totalPosts: sentimentData?.length || 0,
          topDiscussions: sentimentData?.slice(0, 5).map(d => ({
            excerpt: d.excerpt || "",
            sentiment: d.sentiment,
            source: d.source,
          })) || [],
        },
        communityData: activityData?.[0] ? {
          stars: activityData[0].stars || 0,
          forks: activityData[0].forks || 0,
          openIssues: activityData[0].open_issues || 0,
          downloads: activityData[0].downloads || 0,
          contributors: activityData[0].contributors || 0,
        } : null,
      };
    },
    enabled: !!subject,
  });
}
