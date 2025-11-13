import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import type { ReportRow } from "@/features/reports/hooks";
import type { ReportBentoComponent } from "./types";

interface BentoReportRendererProps {
  report: ReportRow;
  components: ReportBentoComponent[];
  isLoadingLayout?: boolean;
}

export function BentoReportRenderer({
  report,
  components,
  isLoadingLayout = false,
}: BentoReportRendererProps) {
  const sortedComponents = useMemo(() => {
    return [...components]
      .filter((c) => c.is_active)
      .sort((a, b) => a.grid_position.order - b.grid_position.order);
  }, [components]);

  if (isLoadingLayout) {
    return (
      <div className="grid grid-cols-12 gap-6 auto-rows-[minmax(240px,auto)]">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="col-span-12 md:col-span-6">
            <Skeleton className="h-64 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (sortedComponents.length === 0) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No layout components configured for this report. Using default view.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-6 auto-rows-[minmax(240px,auto)]">
      {sortedComponents.map((component) => {
        const colSpan = component.grid_position.col_span || 6;
        const rowSpan = component.grid_position.row_span || 1;
        const className = `col-span-12 md:col-span-${colSpan} ${
          rowSpan > 1 ? `md:row-span-${rowSpan}` : ""
        }`;

        return (
          <div key={component.id} className={className}>
            <ComponentRenderer component={component} report={report} />
          </div>
        );
      })}
    </div>
  );
}

interface ComponentRendererProps {
  component: ReportBentoComponent;
  report: ReportRow;
}

function ComponentRenderer({ component, report }: ComponentRendererProps) {
  const { component_type, component_config, data_source, styling } = component;

  // Apply custom styling
  const style = {
    backgroundColor: styling.backgroundColor,
    borderColor: styling.borderColor,
    borderRadius: styling.borderRadius,
    padding: styling.padding,
    boxShadow: styling.shadow,
  };

  switch (component_type) {
    case "text":
      return (
        <Card style={style}>
          {component_config.showTitle !== false && component_config.title && (
            <CardHeader>
              <CardTitle>{component_config.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent>
            <div className="prose dark:prose-invert max-w-none">
              {component_config.content || "No content"}
            </div>
          </CardContent>
        </Card>
      );

    case "chart":
      return (
        <Card style={style}>
          {component_config.showTitle !== false && component_config.title && (
            <CardHeader>
              <CardTitle>{component_config.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent>
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              Chart: {component_config.chartType || "Default"}
              {data_source.chart_id && (
                <div className="text-sm">
                  (Source: {data_source.report_id})
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      );

    case "card":
      return (
        <Card style={style}>
          <CardHeader>
            <CardTitle>
              {component_config.title || "Metric Card"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {component_config.value || "N/A"}
            </div>
            {component_config.description && (
              <p className="text-sm text-muted-foreground mt-2">
                {component_config.description}
              </p>
            )}
          </CardContent>
        </Card>
      );

    case "table":
      return (
        <Card style={style}>
          {component_config.showTitle !== false && component_config.title && (
            <CardHeader>
              <CardTitle>{component_config.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent>
            <div className="text-muted-foreground">
              Table data from: {data_source.table_id || "No source"}
            </div>
          </CardContent>
        </Card>
      );

    case "metric":
      return (
        <div
          className="rounded-lg border bg-card p-6 flex flex-col items-center justify-center"
          style={style}
        >
          <div className="text-4xl font-bold">
            {component_config.value || "0"}
          </div>
          <div className="text-sm text-muted-foreground mt-2">
            {component_config.label || "Metric"}
          </div>
        </div>
      );

    case "divider":
      return <div className="border-t" style={style} />;

    case "image":
      return (
        <Card style={style}>
          {component_config.imageUrl ? (
            <img
              src={component_config.imageUrl}
              alt={component_config.alt || ""}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <CardContent className="flex items-center justify-center h-full">
              <div className="text-muted-foreground">No image</div>
            </CardContent>
          )}
        </Card>
      );

    default:
      return (
        <Card style={style}>
          <CardContent className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">
              Unknown component type: {component_type}
            </div>
          </CardContent>
        </Card>
      );
  }
}
