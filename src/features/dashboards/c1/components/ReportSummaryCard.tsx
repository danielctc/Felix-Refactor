import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReportSummaryProps } from "../types";

export function ReportSummaryCard({ title, summary, sentimentScore }: ReportSummaryProps) {
  return (
    <Card>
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
        <p className="whitespace-pre-line text-sm text-muted-foreground">
          {summary || "No summary provided."}
        </p>
      </CardContent>
    </Card>
  );
}
