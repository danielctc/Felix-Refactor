import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface SignalCurveProps {
  data: Array<{
    t: number;
    stage: string;
    value: number;
  }>;
  theme?: string;
  title?: string;
}

export function SignalCurve({ data, theme = "Technology", title = "Signal Curve" }: SignalCurveProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No curve data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full" data-pdf-chart="signal-curve">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Expectation over time</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            How {theme} expectations change across stages
          </p>
        </div>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]">
            <LineChart
              width={420}
              height={260}
              data={data}
              margin={{ top: 10, right: 20, bottom: 40, left: 100 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="t" 
                label={{ value: "Time progression", position: "insideBottom", offset: -10 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis 
                label={{ value: "Expectations", angle: -90, position: "left", dx: -15 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.stage || `Stage ${payload[0].payload.t}`}</p>
                        <p className="text-xs text-muted-foreground">
                          Value: {payload[0].payload.value}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", r: 4 }}
              />
            </LineChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
