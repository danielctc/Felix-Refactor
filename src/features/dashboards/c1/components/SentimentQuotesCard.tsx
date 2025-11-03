import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { SentimentQuotesProps } from "../types";

export function SentimentQuotesCard({ quotes }: SentimentQuotesProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sentiment Quotes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {quotes.length === 0 && (
          <p className="text-sm text-muted-foreground">No sentiment quotes available.</p>
        )}
        {quotes.map((quote, index) => (
          <div key={`${quote.quote}-${index}`} className="space-y-2 rounded-lg border p-4">
            <p className="text-sm leading-relaxed">“{quote.quote}”</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span
                className={cn(
                  "capitalize",
                  quote.sentiment === "negative" && "text-destructive",
                  quote.sentiment === "positive" && "text-emerald-600 dark:text-emerald-400",
                )}
              >
                {quote.sentiment || "neutral"}
              </span>
              {quote.source && <span>{quote.source}</span>}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
