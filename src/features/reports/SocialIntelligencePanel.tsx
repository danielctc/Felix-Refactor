import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThumbsUp, ThumbsDown, MessageSquare, TrendingUp, Star, GitFork } from "lucide-react";

interface SocialIntelligencePanelProps {
  subject: string;
  sentimentData?: {
    positive: number;
    neutral: number;
    negative: number;
    totalPosts: number;
    topDiscussions: Array<{
      excerpt: string;
      sentiment: string;
      source: string;
    }>;
  };
  communityData?: {
    stars: number;
    forks: number;
    openIssues: number;
    downloads: number;
    contributors: number;
  };
}

export function SocialIntelligencePanel({
  subject,
  sentimentData,
  communityData,
}: SocialIntelligencePanelProps) {
  const totalSentiment = (sentimentData?.positive || 0) + (sentimentData?.neutral || 0) + (sentimentData?.negative || 0);
  const positivePercent = totalSentiment ? Math.round(((sentimentData?.positive || 0) / totalSentiment) * 100) : 0;
  const negativePercent = totalSentiment ? Math.round(((sentimentData?.negative || 0) / totalSentiment) * 100) : 0;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Social Sentiment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Community Sentiment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sentimentData ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ThumbsUp className="h-4 w-4 text-green-500" />
                  <span className="text-sm">Positive</span>
                </div>
                <Badge variant="outline" className="bg-green-50 dark:bg-green-950">
                  {positivePercent}%
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ThumbsDown className="h-4 w-4 text-red-500" />
                  <span className="text-sm">Negative</span>
                </div>
                <Badge variant="outline" className="bg-red-50 dark:bg-red-950">
                  {negativePercent}%
                </Badge>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-2">Top Discussions</p>
                <div className="space-y-2">
                  {sentimentData.topDiscussions?.slice(0, 3).map((discussion, i) => (
                    <div key={i} className="text-xs p-2 bg-muted rounded">
                      <Badge 
                        variant="outline" 
                        className={
                          discussion.sentiment === 'positive' 
                            ? 'bg-green-50 dark:bg-green-950' 
                            : discussion.sentiment === 'negative'
                            ? 'bg-red-50 dark:bg-red-950'
                            : 'bg-gray-50 dark:bg-gray-950'
                        }
                      >
                        {discussion.sentiment}
                      </Badge>
                      <p className="mt-1 text-muted-foreground">{discussion.excerpt}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No sentiment data available</p>
          )}
        </CardContent>
      </Card>

      {/* Community Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Community Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {communityData ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Star className="h-4 w-4" />
                    Stars
                  </div>
                  <p className="text-2xl font-bold">{communityData.stars?.toLocaleString() || 'N/A'}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <GitFork className="h-4 w-4" />
                    Forks
                  </div>
                  <p className="text-2xl font-bold">{communityData.forks?.toLocaleString() || 'N/A'}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4" />
                    Open Issues
                  </div>
                  <p className="text-2xl font-bold">{communityData.openIssues?.toLocaleString() || 'N/A'}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    Downloads
                  </div>
                  <p className="text-2xl font-bold">
                    {communityData.downloads 
                      ? communityData.downloads > 1000000 
                        ? `${(communityData.downloads / 1000000).toFixed(1)}M`
                        : communityData.downloads > 1000
                        ? `${(communityData.downloads / 1000).toFixed(1)}K`
                        : communityData.downloads.toLocaleString()
                      : 'N/A'
                    }
                  </p>
                </div>
              </div>

              {communityData.contributors && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold">{communityData.contributors}</span> active contributors
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No community data available</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
