import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface CapabilityLadderProps {
  data: Array<{
    level?: string;
    score?: number;
    capability?: string;
    description?: string;
  }>;
  title?: string;
}

export function CapabilityLadder({ data, title = "Capability Ladder" }: CapabilityLadderProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No capability data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full" data-pdf-chart="capability-ladder">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Maturity levels</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Progressive capability stages from ad-hoc to optimised
          </p>
        </div>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]">
            <BarChart
              width={420}
              height={300}
              data={data.map(item => ({
                level: item.capability || item.level || 'Unknown',
                score: typeof item.score === 'number' ? item.score : (typeof item.level === 'number' ? item.level : 0)
              }))}
              margin={{ top: 10, right: 20, bottom: 80, left: 100 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="level" 
                stroke="hsl(var(--muted-foreground))"
                angle={-45}
                textAnchor="end"
                height={80}
                tick={{ fontSize: 10 }}
                interval={0}
              />
              <YAxis 
                label={{ value: "Score", angle: -90, position: "left", dx: -15 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.level}</p>
                        <p className="text-xs text-muted-foreground">
                          Score: {payload[0].payload.score}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="score" 
                fill="hsl(var(--primary))"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
