import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface TechFitMapProps {
  data: Array<{
    vendor: string;
    x: number;
    y: number;
  }>;
  xLabel?: string;
  yLabel?: string;
  title?: string;
}

export function TechFitMap({ 
  data, 
  xLabel = "Customer proof", 
  yLabel = "Execution strength",
  title = "TechFit Map"
}: TechFitMapProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">
            {xLabel} vs {yLabel}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Vendors placed on a 2×2 grid using axis labels and region meanings.
          </p>
        </div>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]">
            <ScatterChart
              width={420}
              height={260}
              margin={{ top: 10, right: 20, bottom: 40, left: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name={xLabel}
                domain={[0, 100]}
                label={{ value: xLabel, position: "insideBottom", offset: -10 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name={yLabel}
                domain={[0, 100]}
                label={{ value: yLabel, angle: -90, position: "insideLeft" }}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.vendor}</p>
                        <p className="text-xs text-muted-foreground">
                          {xLabel}: {payload[0].payload.x}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {yLabel}: {payload[0].payload.y}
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
                data={data} 
                fill="hsl(var(--primary))" 
                shape="circle"
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
