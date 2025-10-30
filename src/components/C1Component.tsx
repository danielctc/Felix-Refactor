import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { cn } from "@/lib/utils";

interface SentimentQuote {
  quote: string;
  sentiment?: string;
  source?: string;
}

interface SkillDatum {
  name: string;
  score: number;
}

interface CostItem {
  label: string;
  amount: number;
  period?: string;
}

interface PartnerItem {
  name: string;
  offering?: string;
  category?: string;
  impact?: string;
}

interface C1Sentiment {
  overall?: string;
  score?: number;
  quotes?: SentimentQuote[];
}

interface C1Costs {
  total_cost?: number;
  currency?: string;
  items?: CostItem[];
}

interface C1Partners {
  summary?: string;
  items?: PartnerItem[];
}

export interface C1ReportData {
  title?: string;
  summary?: string;
  sentiment?: C1Sentiment;
  sentiment_quotes?: SentimentQuote[];
  skills?: {
    radar?: SkillDatum[];
    items?: SkillDatum[];
  };
  costs?: C1Costs & { items?: CostItem[] };
  partners?: C1Partners & { items?: PartnerItem[] };
  metadata?: { ttl_seconds?: number } & Record<string, unknown>;
  [key: string]: unknown;
}

interface C1ComponentProps {
  data?: C1ReportData | null;
}

export function C1Component({ data }: C1ComponentProps) {
  if (!data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Canvas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select or build a report to view the canvas.</p>
        </CardContent>
      </Card>
    );
  }

  const sentiment = data.sentiment || { overall: undefined, score: undefined, quotes: data.sentiment_quotes };
  const sentimentQuotes = sentiment.quotes || data.sentiment_quotes || [];
  const skillsRadar = data.skills?.radar || data.skills?.items || [];
  const costItemsData = data.costs?.items;
  const costItems = Array.isArray(costItemsData) ? costItemsData : [];
  const partnerItemsData = data.partners?.items;
  const partnerItems = Array.isArray(partnerItemsData) ? partnerItemsData : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{data.title || "Report Summary"}</span>
            {typeof sentiment?.score === "number" && (
              <Badge variant="secondary" className="text-sm">
                Sentiment Score: {sentiment.score.toFixed(2)}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{data.summary || "No summary provided."}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sentiment Quotes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {sentimentQuotes.length === 0 && (
              <p className="text-sm text-muted-foreground">No sentiment quotes available.</p>
            )}
            {sentimentQuotes.map((quote, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-4">
                <p className="text-sm leading-relaxed">“{quote.quote}”</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className={cn("capitalize", quote.sentiment === "negative" && "text-destructive", quote.sentiment === "positive" && "text-emerald-600 dark:text-emerald-400")}>{quote.sentiment || "neutral"}</span>
                  {quote.source && <span>{quote.source}</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Skills Radar</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {skillsRadar.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No skill data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={skillsRadar}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Tooltip formatter={(value: number) => (typeof value === "number" ? value.toFixed(1) : value)} />
                  <Radar dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.5} />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cost Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {typeof data.costs?.total_cost === "number" && (
              <div className="text-lg font-semibold">
                Total: {data.costs.currency || "$"}{data.costs.total_cost.toLocaleString()}
              </div>
            )}
            {costItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No cost data available.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Period</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {costItems.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.label}</TableCell>
                      <TableCell className="text-right">
                        {data.costs?.currency || "$"}
                        {item.amount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{item.period || ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Strategic Partners</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.partners?.summary && (
              <p className="text-sm text-muted-foreground">{data.partners.summary}</p>
            )}
            <Separator />
            {partnerItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No partner data available.</p>
            ) : (
              <div className="space-y-4">
                {partnerItems.map((partner, index) => (
                  <div key={index} className="space-y-2 rounded-lg border p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{partner.name}</p>
                        {partner.category && (
                          <p className="text-xs text-muted-foreground">{partner.category}</p>
                        )}
                      </div>
                      {partner.offering && <Badge variant="outline">{partner.offering}</Badge>}
                    </div>
                    {partner.impact && (
                      <p className="text-sm text-muted-foreground">{partner.impact}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default C1Component;
