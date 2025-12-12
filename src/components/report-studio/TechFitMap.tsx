import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";

interface TechFitMapProps {
  data: Array<{
    vendor?: string;
    name?: string;
    label?: string;
    x?: number;
    y?: number;
    customer_proof?: number;
    execution_strength?: number;
    notes?: string;
  }>;
  xLabel?: string;
  yLabel?: string;
  title?: string;
  description?: string;
}

export function TechFitMap({ 
  data, 
  xLabel = "Customer proof", 
  yLabel = "Execution",
  title = "TechFit Map",
  description
}: TechFitMapProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No vendor data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Normalize data to ensure consistent format
  const normalizedData = data.map(item => ({
    vendor: item.vendor || item.name || item.label || 'Unknown',
    x: item.x ?? item.customer_proof ?? 0,
    y: item.y ?? item.execution_strength ?? 0,
    notes: item.notes
  }));

  return (
    <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden" data-pdf-chart="tech-fit-map">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent border-b border-border/30">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description && <CardDescription className="mt-1">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="pt-4">
        <div className="mb-4">
          <h3 className="text-base font-semibold tracking-tight">
            {xLabel} vs {yLabel}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Vendors placed on a 2×2 grid using axis labels and region definitions.
          </p>
        </div>
        <div className="w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart
              margin={{ top: 20, right: 30, bottom: 50, left: 70 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name={xLabel}
                domain={[0, 100]}
                label={{ value: xLabel, position: "insideBottom", offset: -10, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name={yLabel}
                domain={[0, 100]}
                label={{ value: yLabel, angle: -90, position: "left", dx: -15, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold text-foreground">{item.vendor}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {xLabel}: <span className="font-medium text-foreground">{item.x}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {yLabel}: <span className="font-medium text-foreground">{item.y}</span>
                        </p>
                        {item.notes && (
                          <p className="text-xs text-muted-foreground mt-1 border-t border-border pt-1">{item.notes}</p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine x={50} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <ReferenceLine y={50} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <Scatter 
                data={normalizedData} 
                fill="hsl(var(--primary))"
                shape="circle"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
