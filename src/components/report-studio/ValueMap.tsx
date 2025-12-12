import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface ValueMapProps {
  data: Array<{
    name: string;
    ease: number;
    impact: number;
    traction: number;
  }>;
  title?: string;
}

export function ValueMap({ data, title = "Value Map" }: ValueMapProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Ease vs Impact</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Options sized by market traction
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
                dataKey="ease" 
                name="Ease"
                domain={[0, 100]}
                label={{ value: "Ease of implementation", position: "insideBottom", offset: -10, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                type="number" 
                dataKey="impact" 
                name="Impact"
                domain={[0, 100]}
                label={{ value: "Business impact", angle: -90, position: "left", dx: -15, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <ZAxis 
                type="number" 
                dataKey="traction" 
                range={[50, 400]} 
                name="Traction"
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Ease: {payload[0].payload.ease}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Impact: {payload[0].payload.impact}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Traction: {payload[0].payload.traction}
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
                data={data} 
                fill="#4285f4"
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
