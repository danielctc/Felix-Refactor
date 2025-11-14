import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ThumbsUp, ThumbsDown, ExternalLink, MessageSquare } from "lucide-react";

interface SocialComment {
  text: string;
  upvotes: number;
  subreddit?: string;
  permalink?: string;
  sentiment: "positive" | "negative" | "neutral";
  author?: string;
}

interface SocialSentimentData {
  positive: SocialComment[];
  negative: SocialComment[];
  neutral?: SocialComment[];
}

interface SocialSentimentCardProps {
  data: SocialSentimentData | string;
  title?: string;
  description?: string;
}

function parseSocialSentiment(raw: unknown): SocialSentimentData {
  // Handle string JSON
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parseSocialSentiment(parsed);
    } catch {
      return { positive: [], negative: [] };
    }
  }
  
  // Handle object with positive/negative arrays
  if (raw && typeof raw === 'object') {
    const obj = raw as any;
    return {
      positive: Array.isArray(obj.positive) ? obj.positive : [],
      negative: Array.isArray(obj.negative) ? obj.negative : [],
      neutral: Array.isArray(obj.neutral) ? obj.neutral : [],
    };
  }
  
  return { positive: [], negative: [] };
}

export function SocialSentimentCard({ data, title = "Social Sentiment", description = "User opinions from Reddit and community forums" }: SocialSentimentCardProps) {
  const sentiment = parseSocialSentiment(data);
  const positiveCount = sentiment.positive.length;
  const negativeCount = sentiment.negative.length;
  const neutralCount = sentiment.neutral?.length || 0;
  
  if (positiveCount === 0 && negativeCount === 0 && neutralCount === 0) {
    return null;
  }
  
  return (
    <Card className="report-section">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={positiveCount > 0 ? "positive" : "negative"} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="positive" className="gap-2">
              <ThumbsUp className="h-4 w-4" />
              Positive ({positiveCount})
            </TabsTrigger>
            <TabsTrigger value="negative" className="gap-2">
              <ThumbsDown className="h-4 w-4" />
              Negative ({negativeCount})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="positive" className="space-y-4 mt-4">
            {sentiment.positive.map((comment, index) => (
              <div 
                key={index}
                className="border-l-4 border-l-success bg-success/5 p-4 rounded-r-lg space-y-2"
              >
                <p className="text-sm leading-relaxed">{comment.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="gap-1 bg-background">
                    <ThumbsUp className="h-3 w-3 text-success" />
                    {comment.upvotes} upvotes
                  </Badge>
                  
                  {comment.subreddit && (
                    <span className="font-medium">r/{comment.subreddit}</span>
                  )}
                  
                  {comment.permalink && (
                    <a 
                      href={comment.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      View on Reddit
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
            
            {positiveCount === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No positive comments found
              </p>
            )}
          </TabsContent>
          
          <TabsContent value="negative" className="space-y-4 mt-4">
            {sentiment.negative.map((comment, index) => (
              <div 
                key={index}
                className="border-l-4 border-l-destructive bg-destructive/5 p-4 rounded-r-lg space-y-2"
              >
                <p className="text-sm leading-relaxed">{comment.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="gap-1 bg-background">
                    <ThumbsDown className="h-3 w-3 text-destructive" />
                    {comment.upvotes} upvotes
                  </Badge>
                  
                  {comment.subreddit && (
                    <span className="font-medium">r/{comment.subreddit}</span>
                  )}
                  
                  {comment.permalink && (
                    <a 
                      href={comment.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      View on Reddit
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
            
            {negativeCount === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No negative comments found
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
