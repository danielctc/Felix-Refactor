import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";

interface ValueMapProps {
  data: Array<{
    name?: string;
    label?: string;
    ease?: number;
    impact?: number;
    traction?: number;
    x?: number;
    y?: number;
    value?: number;
  }>;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  description?: string;
}

export function ValueMap({ 
  data, 
  title = "Value Map",
  xLabel = "Ease of implementation",
  yLabel = "Business impact",
  description
}: ValueMapProps) {
  // Normalize data to support both formats (ease/impact/traction and x/y/value)
  const normalizedData = data.map(item => ({
    name: item.name || item.label || 'Unknown',
    ease: item.ease ?? item.x ?? 0,
    impact: item.impact ?? item.y ?? 0,
    traction: item.traction ?? item.value ?? 50,
  }));

  if (!data || data.length === 0) {
    return (
      <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No value map data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent border-b border-border/30">
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        {description && <CardDescription className="mt-1">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="pt-4">
        <div className="mb-4">
          <h3 className="text-base font-semibold tracking-tight">{xLabel} vs {yLabel}</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Options sized by relative weight/traction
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
                dataKey="ease" 
                name={xLabel}
                domain={[0, 100]}
                label={{ value: xLabel, position: "insideBottom", offset: -10, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <YAxis 
                type="number" 
                dataKey="impact" 
                name={yLabel}
                domain={[0, 100]}
                label={{ value: yLabel, angle: -90, position: "left", dx: -15, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <ZAxis 
                type="number" 
                dataKey="traction" 
                range={[100, 600]} 
                name="Weight"
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold text-foreground">{payload[0].payload.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {xLabel}: <span className="font-medium text-foreground">{payload[0].payload.ease}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {yLabel}: <span className="font-medium text-foreground">{payload[0].payload.impact}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Weight: <span className="font-medium text-foreground">{payload[0].payload.traction}</span>
                        </p>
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
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
