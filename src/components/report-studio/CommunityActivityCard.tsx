import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Star, GitFork, MessageCircle, Users, TrendingUp } from "lucide-react";
import { formatNumber } from "@/lib/i18n/formatting";

interface CommunityStats {
  github?: {
    stars: number;
    forks: number;
    open_issues: number;
    watchers?: number;
    repository_url: string;
  };
  stackoverflow?: {
    questions: number;
    tag_url: string;
  };
  discord?: {
    members: number;
    invite_url?: string;
  };
  forum?: {
    posts: number;
    forum_url: string;
  };
}

interface CommunityActivityCardProps {
  data: CommunityStats | string;
  title?: string;
  description?: string;
}

function parseCommunityStats(raw: unknown): CommunityStats {
  // Handle string JSON
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parseCommunityStats(parsed);
    } catch {
      return {};
    }
  }
  
  // Handle object
  if (raw && typeof raw === 'object') {
    return raw as CommunityStats;
  }
  
  return {};
}

export function CommunityActivityCard({ 
  data, 
  title = "Community Activity", 
  description = "Developer community engagement and open-source presence" 
}: CommunityActivityCardProps) {
  const stats = parseCommunityStats(data);
  
  const hasData = stats.github || stats.stackoverflow || stats.discord || stats.forum;
  
  if (!hasData) {
    return null;
  }
  
  return (
    <Card className="report-section">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Users className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* GitHub Stats */}
        {stats.github && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                </svg>
                GitHub Repository
              </h4>
              {stats.github.repository_url && (
                <a 
                  href={stats.github.repository_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  View Repository
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-chart-1/10 to-chart-1/5 p-4 rounded-lg border border-chart-1/20">
                <div className="flex items-center gap-2 text-chart-1 mb-1">
                  <Star className="h-4 w-4" />
                  <span className="text-xs font-medium">Stars</span>
                </div>
                <p className="text-2xl font-bold">{formatNumber(stats.github.stars)}</p>
              </div>
              
              <div className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 p-4 rounded-lg border border-chart-2/20">
                <div className="flex items-center gap-2 text-chart-2 mb-1">
                  <GitFork className="h-4 w-4" />
                  <span className="text-xs font-medium">Forks</span>
                </div>
                <p className="text-2xl font-bold">{formatNumber(stats.github.forks)}</p>
              </div>
              
              <div className="bg-gradient-to-br from-chart-3/10 to-chart-3/5 p-4 rounded-lg border border-chart-3/20">
                <div className="flex items-center gap-2 text-chart-3 mb-1">
                  <MessageCircle className="h-4 w-4" />
                  <span className="text-xs font-medium">Issues</span>
                </div>
                <p className="text-2xl font-bold">{formatNumber(stats.github.open_issues)}</p>
              </div>
              
              {stats.github.watchers !== undefined && (
                <div className="bg-gradient-to-br from-chart-4/10 to-chart-4/5 p-4 rounded-lg border border-chart-4/20">
                  <div className="flex items-center gap-2 text-chart-4 mb-1">
                    <Users className="h-4 w-4" />
                    <span className="text-xs font-medium">Watchers</span>
                  </div>
                  <p className="text-2xl font-bold">{formatNumber(stats.github.watchers)}</p>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Stack Overflow Stats */}
        {stats.stackoverflow && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M15 21h-10v-2h10v2zm6-11.665l-1.621-9.335-1.993.346 1.62 9.335 1.994-.346zm-5.964 6.937l-9.746-.975-.186 2.016 9.755.879.177-1.92zm.538-2.587l-9.276-2.608-.526 1.954 9.306 2.5.496-1.846zm1.204-2.413l-8.297-4.864-1.029 1.743 8.298 4.865 1.028-1.744zm1.866-1.467l-5.339-7.829-1.672 1.14 5.339 7.829 1.672-1.14zm-2.644 4.195v8h-12v-8h-2v10h16v-10h-2z" />
                </svg>
                Stack Overflow
              </h4>
              {stats.stackoverflow.tag_url && (
                <a 
                  href={stats.stackoverflow.tag_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  View Tag
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            
            <div className="bg-gradient-to-br from-chart-5/10 to-chart-5/5 p-4 rounded-lg border border-chart-5/20">
              <div className="flex items-center gap-2 text-chart-5 mb-1">
                <MessageCircle className="h-4 w-4" />
                <span className="text-xs font-medium">Questions</span>
              </div>
              <p className="text-2xl font-bold">{formatNumber(stats.stackoverflow.questions)}</p>
            </div>
          </div>
        )}
        
        {/* Discord Stats */}
        {stats.discord && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm flex items-center gap-2">
                <MessageCircle className="h-4 w-4" />
                Discord Community
              </h4>
              {stats.discord.invite_url && (
                <a 
                  href={stats.discord.invite_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  Join Server
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            
            <div className="bg-gradient-to-br from-chart-6/10 to-chart-6/5 p-4 rounded-lg border border-chart-6/20">
              <div className="flex items-center gap-2 text-chart-6 mb-1">
                <Users className="h-4 w-4" />
                <span className="text-xs font-medium">Members</span>
              </div>
              <p className="text-2xl font-bold">{formatNumber(stats.discord.members)}</p>
            </div>
          </div>
        )}
        
        {/* Community Forum Stats */}
        {stats.forum && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Community Forum
              </h4>
              {stats.forum.forum_url && (
                <a 
                  href={stats.forum.forum_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  Visit Forum
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            
            <div className="bg-gradient-to-br from-chart-7/10 to-chart-7/5 p-4 rounded-lg border border-chart-7/20">
              <div className="flex items-center gap-2 text-chart-7 mb-1">
                <MessageCircle className="h-4 w-4" />
                <span className="text-xs font-medium">Posts</span>
              </div>
              <p className="text-2xl font-bold">{formatNumber(stats.forum.posts)}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
