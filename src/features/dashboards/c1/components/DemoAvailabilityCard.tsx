import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DemoAvailabilityCardProps } from "../types";

export function DemoAvailabilityCard({ data }: DemoAvailabilityCardProps) {
  if (!data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Demo availability</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No demo information captured.</p>
        </CardContent>
      </Card>
    );
  }

  const statusLabel = data.available ? "Demo available" : "Demo unavailable";
  const badgeVariant: "secondary" | "destructive" = data.available ? "secondary" : "destructive";

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Demo availability</CardTitle>
          <div className="inline-block rounded-full p-[1px]" style={{ background: data.available ? 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' : 'linear-gradient(135deg, hsl(0 84% 60%), hsl(0 72% 51%))' }}>
            <div className="rounded-full bg-background px-3 py-1">
              <span className="text-xs font-medium text-foreground uppercase tracking-wide">{statusLabel}</span>
            </div>
          </div>
        </div>
        {data.format && (
          <p className="text-sm text-muted-foreground">Format: {data.format}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold">Access guidance</h4>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{data.access_steps}</p>
          {data.contact && (
            <p className="text-sm text-muted-foreground mt-2">Contact: {data.contact}</p>
          )}
        </div>
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Supporting evidence</h4>
          <ul className="space-y-3">
            {data.evidence.map((item, index) => (
              <li key={`${item.permalink}-${index}`} className="text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{item.summary}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
                  <span>{item.source}</span>
                  <span aria-hidden="true">•</span>
                  <span>Last verified {new Date(item.last_verified).toLocaleDateString("en-GB")}</span>
                  <a
                    className="inline-flex items-center gap-1 text-primary hover:underline normal-case"
                    href={item.permalink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

export default DemoAvailabilityCard;
