import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ThumbsUp, ThumbsDown, Minus, ExternalLink, MessageSquare, Quote } from "lucide-react";

interface SocialComment {
  text: string;
  upvotes?: number;
  subreddit?: string;
  permalink?: string;
  sentiment?: "positive" | "negative" | "neutral";
  author?: string;
  source?: string;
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

function parseSource(text: string): { quote: string; source: string } {
  // Extract source from formats like:
  // "Quote text" - Source description
  // "Quote text" — Source description
  const match = text.match(/^[""](.+?)[""][\s]*[-–—][\s]*(.+)$/s);
  if (match) {
    return { quote: match[1].trim(), source: match[2].trim() };
  }
  return { quote: text, source: '' };
}

function normalizeComment(item: any): SocialComment {
  // Handle different formats: {text, quote} and various source fields
  return {
    text: item.text || item.quote || item.content || '',
    upvotes: item.upvotes || item.votes || 0,
    subreddit: item.subreddit || item.platform,
    permalink: item.permalink || item.url || item.link,
    sentiment: item.sentiment,
    author: item.author || item.user,
    source: item.source
  };
}

function parseSocialSentiment(raw: unknown): SocialSentimentData {
  // Handle string JSON
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parseSocialSentiment(parsed);
    } catch {
      return { positive: [], negative: [], neutral: [] };
    }
  }
  
  // Handle object with positive/negative/neutral arrays
  if (raw && typeof raw === 'object') {
    const obj = raw as any;
    
    // Normalize arrays - handle various formats
    const normalizeArray = (arr: any): SocialComment[] => {
      if (!Array.isArray(arr)) return [];
      return arr
        .map(normalizeComment)
        .filter(c => c.text && c.text.length > 10 && !c.text.includes('No positive sentiment') && !c.text.includes('No negative sentiment') && !c.text.includes('not available'));
    };
    
    return {
      positive: normalizeArray(obj.positive),
      negative: normalizeArray(obj.negative),
      neutral: normalizeArray(obj.neutral),
    };
  }
  
  return { positive: [], negative: [], neutral: [] };
}

function CommentCard({ 
  comment, 
  variant 
}: { 
  comment: SocialComment; 
  variant: 'positive' | 'negative' | 'neutral';
}) {
  const { quote, source } = parseSource(comment.text);
  const actualSource = source || comment.source || comment.author;
  
  const borderColor = variant === 'positive' 
    ? 'border-l-emerald-500' 
    : variant === 'negative' 
      ? 'border-l-rose-500' 
      : 'border-l-slate-400';
  
  const bgColor = variant === 'positive'
    ? 'bg-emerald-500/5'
    : variant === 'negative'
      ? 'bg-rose-500/5'
      : 'bg-slate-500/5';

  return (
    <div className={`border-l-4 ${borderColor} ${bgColor} p-5 rounded-r-lg space-y-3`}>
      <div className="flex gap-3">
        <Quote className="h-5 w-5 text-muted-foreground/50 flex-shrink-0 mt-0.5" />
        <blockquote className="text-sm leading-relaxed italic text-foreground/90">
          {quote}
        </blockquote>
      </div>
      
      {actualSource && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pl-8">
          <span className="font-medium">— {actualSource}</span>
          
          {comment.upvotes !== undefined && comment.upvotes > 0 && (
            <Badge variant="outline" className="gap-1 bg-background/50">
              <ThumbsUp className="h-3 w-3" />
              {comment.upvotes}
            </Badge>
          )}
          
          {comment.subreddit && (
            <Badge variant="secondary" className="text-xs">
              r/{comment.subreddit}
            </Badge>
          )}
          
          {comment.permalink && (
            <a 
              href={comment.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline ml-auto"
            >
              View source
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export function SocialSentimentCard({ 
  data, 
  title = "Community Sentiment", 
  description = "Aggregated opinions from industry forums, Reddit, and community discussions" 
}: SocialSentimentCardProps) {
  const sentiment = parseSocialSentiment(data);
  const positiveCount = sentiment.positive.length;
  const negativeCount = sentiment.negative.length;
  const neutralCount = sentiment.neutral?.length || 0;
  const totalCount = positiveCount + negativeCount + neutralCount;
  
  if (totalCount === 0) {
    return null;
  }
  
  const hasNeutral = neutralCount > 0;
  const defaultTab = positiveCount > 0 ? "positive" : negativeCount > 0 ? "negative" : "neutral";
  
  return (
    <Card className="report-section overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-xl flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">
            {totalCount} {totalCount === 1 ? 'comment' : 'comments'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className={`grid w-full ${hasNeutral ? 'grid-cols-3' : 'grid-cols-2'} mb-4`}>
            <TabsTrigger value="positive" className="gap-2 data-[state=active]:bg-emerald-500/10">
              <ThumbsUp className="h-4 w-4 text-emerald-600" />
              <span className="hidden sm:inline">Positive</span>
              <span className="text-xs opacity-70">({positiveCount})</span>
            </TabsTrigger>
            {hasNeutral && (
              <TabsTrigger value="neutral" className="gap-2 data-[state=active]:bg-slate-500/10">
                <Minus className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Neutral</span>
                <span className="text-xs opacity-70">({neutralCount})</span>
              </TabsTrigger>
            )}
            <TabsTrigger value="negative" className="gap-2 data-[state=active]:bg-rose-500/10">
              <ThumbsDown className="h-4 w-4 text-rose-600" />
              <span className="hidden sm:inline">Critical</span>
              <span className="text-xs opacity-70">({negativeCount})</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="positive" className="space-y-3 mt-0">
            {sentiment.positive.map((comment, index) => (
              <CommentCard key={index} comment={comment} variant="positive" />
            ))}
            {positiveCount === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No positive comments found
              </p>
            )}
          </TabsContent>
          
          {hasNeutral && (
            <TabsContent value="neutral" className="space-y-3 mt-0">
              {sentiment.neutral?.map((comment, index) => (
                <CommentCard key={index} comment={comment} variant="neutral" />
              ))}
              {neutralCount === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No neutral comments found
                </p>
              )}
            </TabsContent>
          )}
          
          <TabsContent value="negative" className="space-y-3 mt-0">
            {sentiment.negative.map((comment, index) => (
              <CommentCard key={index} comment={comment} variant="negative" />
            ))}
            {negativeCount === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No critical comments found
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}