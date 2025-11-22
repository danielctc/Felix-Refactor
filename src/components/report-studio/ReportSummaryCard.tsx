import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReportSummaryProps } from "@/features/dashboards/c1/types";

export function ReportSummaryCard({ title, summary, sentimentScore }: ReportSummaryProps) {
  const glassmorphism = useMemo(() => {
    const variants = ['blue-teal', 'purple-pink', 'gold-orange'] as const;
    return variants[Math.floor(Math.random() * variants.length)];
  }, []);

  return (
    <Card glassmorphism={glassmorphism}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{title || "Report Summary"}</span>
          {typeof sentimentScore === "number" && (
            <Badge variant="secondary" className="text-sm">
              Sentiment Score: {sentimentScore.toFixed(2)}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {summary && (
          <p className="whitespace-pre-line text-sm text-muted-foreground">
            {summary}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
