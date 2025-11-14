import { Card } from "@/components/ui/card";
import { Quote } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AnalystQuote {
  analyst_name: string;
  firm?: string;
  quote: string;
  date?: string;
  rating?: string;
  source_url?: string;
}

interface AnalystOpinionBlockProps {
  quotes: AnalystQuote[];
  title?: string;
}

export const AnalystOpinionBlock = ({ quotes, title = "Analyst Opinions" }: AnalystOpinionBlockProps) => {
  if (!quotes || quotes.length === 0) return null;

  return (
    <section className="report-section space-y-4">
      <div className="flex items-center gap-2">
        <Quote className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {quotes.map((quote, index) => (
          <Card key={index} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm">{quote.analyst_name}</p>
                  {quote.firm && (
                    <Badge variant="secondary" className="text-xs">
                      {quote.firm}
                    </Badge>
                  )}
                  {quote.rating && (
                    <Badge variant="outline" className="text-xs">
                      {quote.rating}
                    </Badge>
                  )}
                </div>
                {quote.date && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(quote.date).toLocaleDateString()}
                  </p>
                )}
              </div>
              <Quote className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>

            <blockquote className="text-sm italic text-muted-foreground border-l-2 border-primary pl-3">
              "{quote.quote}"
            </blockquote>

            {quote.source_url && (
              <a
                href={quote.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline inline-block"
              >
                View Source →
              </a>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
};
