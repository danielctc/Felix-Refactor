import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface TechFitMapProps {
  data: Array<{
    vendor?: string;
    name?: string;
    x?: number;
    y?: number;
    customer_proof?: number;
    execution_strength?: number;
    notes?: string;
  }>;
  xLabel?: string;
  yLabel?: string;
  title?: string;
}

export function TechFitMap({ 
  data, 
  xLabel = "Customer proof", 
  yLabel = "Execution",
  title = "TechFit Map"
}: TechFitMapProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full">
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

  return (
    <Card className="h-full" data-pdf-chart="tech-fit-map">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">
            {xLabel} vs {yLabel}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Vendors placed on a 2×2 grid using axis labels and region definitions.
          </p>
        </div>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]">
            <ScatterChart
              width={420}
              height={260}
              margin={{ top: 10, right: 20, bottom: 40, left: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name={xLabel}
                domain={[0, 100]}
                label={{ value: xLabel, position: "insideBottom", offset: -10, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name={yLabel}
                domain={[0, 100]}
                label={{ value: yLabel, angle: -90, position: "left", dx: -15, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    const vendor = item.vendor || item.name || 'Unknown';
                    const xValue = item.x ?? item.customer_proof ?? 0;
                    const yValue = item.y ?? item.execution_strength ?? 0;
                    
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{vendor}</p>
                        <p className="text-xs text-muted-foreground">
                          {xLabel}: {xValue}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {yLabel}: {yValue}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine x={50} stroke="#9ca3af" strokeDasharray="3 3" />
              <ReferenceLine y={50} stroke="#9ca3af" strokeDasharray="3 3" />
              <Scatter 
                data={data.map(item => ({
                  vendor: item.vendor || item.name || 'Unknown',
                  x: item.x ?? item.customer_proof ?? 0,
                  y: item.y ?? item.execution_strength ?? 0
                }))} 
                fill="#4285f4"
                shape="circle"
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
