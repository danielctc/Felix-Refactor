import { useMemo } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type ParsedC1 = {
  description?: string;
  layout?: unknown;
  summary?: string;
  widgets?: Array<{ id?: string; type?: string; title?: string }>;
  [key: string]: unknown;
};

function extractWidgets(parsed: ParsedC1 | null): ParsedC1["widgets"] {
  if (!parsed) return undefined;

  const widgets = parsed.widgets;
  if (Array.isArray(widgets)) {
    return widgets.filter((item) => typeof item === "object" && item !== null);
  }

  const layout = parsed.layout;
  if (Array.isArray(layout)) {
    return layout
      .flatMap((row) => {
        if (Array.isArray(row)) return row;
        if (typeof row === "object" && row && "widgets" in row) {
          const rowWidgets = (row as { widgets?: unknown }).widgets;
          return Array.isArray(rowWidgets) ? rowWidgets : [];
        }
        return [];
      })
      .filter((item): item is { id?: string; type?: string; title?: string } =>
        typeof item === "object" && item !== null,
      );
  }

  return undefined;
}

function normaliseWidgetTitle(widget: {
  id?: string;
  type?: string;
  title?: string;
}): string {
  if (typeof widget.title === "string" && widget.title.trim()) {
    return widget.title.trim();
  }

  if (typeof widget.type === "string" && widget.type.trim()) {
    return widget.type.trim();
  }

  if (typeof widget.id === "string" && widget.id.trim()) {
    return widget.id.trim();
  }

  return "Widget";
}

export interface GenUIRendererProps {
  /**
   * Raw response returned by the internal analysis endpoint.
   */
  c1Response: string;
}

/**
 * Lightweight renderer that provides feedback about the analysis response without
 * depending on the closed-source GenUI SDK. It surfaces a human readable
 * summary and falls back to a formatted JSON preview when the structure is
 * unknown.
 */
export function GenUIRenderer({ c1Response }: GenUIRendererProps) {
  const { parsed, widgets, prettyJson } = useMemo(() => {
    try {
      const json = JSON.parse(c1Response) as ParsedC1;
      const extractedWidgets = extractWidgets(json);
      return {
        parsed: json,
        widgets: extractedWidgets,
        prettyJson: JSON.stringify(json, null, 2),
      };
    } catch (error) {
      return {
        parsed: null,
        widgets: undefined,
        prettyJson: null,
      };
    }
  }, [c1Response]);

  const hasStructuredSummary = Boolean(parsed?.summary || parsed?.description);

  return (
    <div className="flex flex-col gap-4">
      {!parsed && (
        <Alert variant="destructive">
          <AlertTitle>Unrecognised response</AlertTitle>
          <AlertDescription>
            The preview could not parse the data from the analysis endpoint. Showing
            the raw response below.
          </AlertDescription>
        </Alert>
      )}

      {parsed && hasStructuredSummary && (
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {parsed.summary ?? parsed.description}
            </p>
          </CardContent>
        </Card>
      )}

      {parsed && widgets && widgets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Detected widgets</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {widgets.map((widget, index) => (
              <Badge key={widget.id ?? `${index}-${widget.type ?? "widget"}`}>
                {normaliseWidgetTitle(widget)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {parsed && (
        <Card>
          <CardHeader>
            <CardTitle>Response details</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[420px] overflow-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
              {prettyJson}
            </pre>
          </CardContent>
        </Card>
      )}

      {!parsed && (
        <pre className="max-h-[420px] overflow-auto rounded-md border bg-muted/40 p-4 text-xs leading-relaxed">
          {c1Response}
        </pre>
      )}

      <Separator />
      <p className="text-xs text-muted-foreground">
        This fallback renderer keeps the dashboard preview functional even when
        proprietary SDK packages are unavailable. For a richer visualisation,
        install the official GenUI SDK and swap this component back in.
      </p>
    </div>
  );
}

export default GenUIRenderer;
