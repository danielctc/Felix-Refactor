import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";

interface ValueMapProps {
  data: Array<{
    name: string;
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
    name: item.name,
    ease: item.ease ?? item.x ?? 0,
    impact: item.impact ?? item.y ?? 0,
    traction: item.traction ?? item.value ?? 50,
  }));

  return (
    <Card className="h-full rounded-xl shadow-lg overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent border-b">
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
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]" style={{ minHeight: '320px' }}>
            <ScatterChart
              width={480}
              height={320}
              margin={{ top: 20, right: 30, bottom: 50, left: 70 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                type="number" 
                dataKey="ease" 
                name={xLabel}
                domain={[0, 100]}
                label={{ value: xLabel, position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis 
                type="number" 
                dataKey="impact" 
                name={yLabel}
                domain={[0, 100]}
                label={{ value: yLabel, angle: -90, position: "left", dx: -15, fill: "hsl(var(--muted-foreground))" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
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
                        <p className="font-semibold text-popover-foreground">{payload[0].payload.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {xLabel}: {payload[0].payload.ease}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {yLabel}: {payload[0].payload.impact}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Weight: {payload[0].payload.traction}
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
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
