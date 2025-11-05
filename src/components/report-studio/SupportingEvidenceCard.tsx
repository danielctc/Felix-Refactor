import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import { formatDate } from "@/lib/i18n/formatting";

interface Evidence {
  summary: string;
  source?: string;
  permalink?: string;
  verified_date?: string;
  is_official?: boolean;
}

interface SupportingEvidenceCardProps {
  evidence: Evidence | Evidence[] | string;
  title?: string;
  description?: string;
}

function parseEvidence(raw: unknown): Evidence[] {
  // Handle string JSON
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parseEvidence(parsed);
    } catch {
      // If it's not JSON, treat as a single summary
      return [{ summary: raw }];
    }
  }
  
  // Handle array
  if (Array.isArray(raw)) {
    return raw.map(item => {
      if (typeof item === 'string') {
        return { summary: item };
      }
      return item as Evidence;
    });
  }
  
  // Handle single object
  if (raw && typeof raw === 'object') {
    return [raw as Evidence];
  }
  
  return [];
}

export function SupportingEvidenceCard({ evidence, title = "Supporting Evidence", description }: SupportingEvidenceCardProps) {
  const evidenceItems = parseEvidence(evidence);
  
  if (evidenceItems.length === 0) {
    return null;
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">
        {evidenceItems.map((item, index) => (
          <div 
            key={index}
            className="border-l-4 border-l-primary/30 pl-4 py-2 space-y-2"
          >
            <p className="text-sm leading-relaxed">{item.summary}</p>
            
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {item.is_official && (
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-success" />
                  Official Source
                </Badge>
              )}
              
              {item.source && (
                <span className="font-medium">{item.source}</span>
              )}
              
              {item.verified_date && (
                <span>Verified: {formatDate(item.verified_date)}</span>
              )}
              
              {item.permalink && (
                <a 
                  href={item.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  View Source
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
