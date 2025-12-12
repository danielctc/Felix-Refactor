import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

interface SentimentData {
  overall_score?: number;
  summary?: string;
  breakdown?: Array<{ name: string; value: number }>;
  trends?: Array<{ name: string; value: number }>;
  key_themes?: string[];
}

interface SentimentSectionProps {
  data: SentimentData;
}

// Design system chart colors - vibrant professional palette
const CHART_COLORS = {
  primary: "hsl(217, 91%, 60%)",      // Blue
  secondary: "hsl(280, 65%, 60%)",     // Purple/Accent
  success: "hsl(142, 71%, 45%)",       // Green
  warning: "hsl(38, 92%, 50%)",        // Orange/Gold
  info: "hsl(199, 89%, 48%)",          // Cyan
  radar: "hsl(280, 65%, 60%)",         // Purple for radar
  line: "hsl(142, 71%, 45%)",          // Green for trends
  bar: "hsl(217, 91%, 60%)",           // Blue for bars
};

function getScoreColor(score: number): string {
  if (score >= 75) return "text-green-500";
  if (score >= 50) return "text-yellow-500";
  return "text-red-500";
}

function getScoreBadge(score: number): { variant: "default" | "secondary" | "destructive"; label: string } {
  if (score >= 75) return { variant: "default", label: "Positive" };
  if (score >= 50) return { variant: "secondary", label: "Neutral" };
  return { variant: "destructive", label: "Negative" };
}

export function SentimentSection({ data }: SentimentSectionProps) {
  if (!data) return null;

  const scoreBadge = data.overall_score ? getScoreBadge(data.overall_score) : null;

  return (
    <Card className="bg-gradient-to-br from-card to-accent/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">Social Sentiment Analysis</CardTitle>
          {data.overall_score !== undefined && (
            <div className="flex items-center gap-3">
              <span className={`text-3xl font-bold ${getScoreColor(data.overall_score)}`}>
                {data.overall_score}
              </span>
              {scoreBadge && (
                <Badge variant={scoreBadge.variant}>{scoreBadge.label}</Badge>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary */}
        {data.summary && (
          <p className="text-muted-foreground">{data.summary}</p>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sentiment Breakdown - Radar Chart */}
          {data.breakdown && data.breakdown.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Sentiment by Source</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data.breakdown}>
                    <PolarGrid strokeDasharray="3 3" />
                    <PolarAngleAxis 
                      dataKey="name" 
                      tick={{ fontSize: 12 }}
                      className="fill-muted-foreground"
                    />
                    <PolarRadiusAxis 
                      angle={30} 
                      domain={[0, 100]} 
                      tick={{ fontSize: 10 }}
                    />
                    <Radar
                      name="Score"
                      dataKey="value"
                      stroke={CHART_COLORS.radar}
                      fill={CHART_COLORS.radar}
                      fillOpacity={0.5}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }} 
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Sentiment Trends - Line Chart */}
          {data.trends && data.trends.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Sentiment Trend (6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={data.trends}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 12 }}
                      className="fill-muted-foreground"
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      tick={{ fontSize: 12 }}
                      className="fill-muted-foreground"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke={CHART_COLORS.line} 
                      strokeWidth={3}
                      dot={{ fill: CHART_COLORS.line, strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, fill: CHART_COLORS.line }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Breakdown Bar Chart */}
          {data.breakdown && data.breakdown.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Score Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.breakdown} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      type="number" 
                      domain={[0, 100]} 
                      tick={{ fontSize: 12 }}
                      className="fill-muted-foreground"
                    />
                    <YAxis 
                      type="category" 
                      dataKey="name" 
                      width={120}
                      tick={{ fontSize: 12 }}
                      className="fill-muted-foreground"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }} 
                    />
                    <Bar 
                      dataKey="value" 
                      fill={CHART_COLORS.bar} 
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Key Themes */}
          {data.key_themes && data.key_themes.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Key Discussion Themes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {data.key_themes.map((theme, index) => (
                    <Badge 
                      key={index} 
                      variant="outline"
                      className="px-3 py-1.5 text-sm"
                    >
                      {theme}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
