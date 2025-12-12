import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface FeaturePriorityGridProps {
  data: Array<{
    feature: string;
    importance: number;
    delight: number;
  }>;
  title?: string;
}

export function FeaturePriorityGrid({ data, title = "Feature Priority Grid" }: FeaturePriorityGridProps) {
  return (
    <Card className="h-full" data-pdf-chart="feature-priority-grid">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Importance vs Delight</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Feature prioritization based on user needs and satisfaction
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
                dataKey="importance" 
                name="Importance"
                domain={[0, 100]}
                label={{ value: "Importance", position: "insideBottom", offset: -10, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                type="number" 
                dataKey="delight" 
                name="Delight"
                domain={[0, 100]}
                label={{ value: "User delight", angle: -90, position: "left", dx: -15, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.feature}</p>
                        <p className="text-xs text-muted-foreground">
                          Importance: {payload[0].payload.importance}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Delight: {payload[0].payload.delight}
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
                shape="circle"
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
