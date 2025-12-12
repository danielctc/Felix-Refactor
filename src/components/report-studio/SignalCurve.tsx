import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface SignalCurveDataPoint {
  t?: number;
  stage?: string;
  value?: number;
  // Alternative formats from Gemini
  x?: number;
  y?: number;
  label?: string;
  name?: string;
  time?: number;
  expectation?: number;
}

interface SignalCurveProps {
  data: SignalCurveDataPoint[];
  theme?: string;
  title?: string;
}

// Normalize incoming data to expected format
function normalizeData(rawData: SignalCurveDataPoint[]): Array<{ t: number; stage: string; value: number }> {
  if (!rawData || !Array.isArray(rawData)) return [];
  
  return rawData.map((item, index) => ({
    t: item.t ?? item.x ?? item.time ?? index + 1,
    stage: item.stage || item.label || item.name || `Stage ${index + 1}`,
    value: item.value ?? item.y ?? item.expectation ?? 0,
  }));
}

export function SignalCurve({ data, theme = "Technology", title = "Signal Curve" }: SignalCurveProps) {
  const normalizedData = normalizeData(data);
  
  if (!normalizedData || normalizedData.length === 0) {
    return (
      <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20">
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
    <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20" data-pdf-chart="signal-curve">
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
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={normalizedData}
              margin={{ top: 10, right: 20, bottom: 40, left: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="stage" 
                label={{ value: "Time progression", position: "insideBottom", offset: -10, className: "fill-muted-foreground" }}
                className="fill-muted-foreground"
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <YAxis 
                label={{ value: "Expectations", angle: -90, position: "left", dx: -15, className: "fill-muted-foreground" }}
                className="fill-muted-foreground"
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold text-foreground">{payload[0].payload.stage || `Stage ${payload[0].payload.t}`}</p>
                        <p className="text-sm text-muted-foreground">
                          Value: <span className="font-medium text-foreground">{payload[0].payload.value}</span>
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
                activeDot={{ r: 6, fill: "hsl(var(--primary))" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
