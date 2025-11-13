import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface SignalHorizonProps {
  data: Array<{
    name: string;
    socialMomentum: number;
    llmCuriosity: number;
    confidence: number;
  }>;
  title?: string;
}

export function SignalHorizon({ data, title = "Signal Horizon" }: SignalHorizonProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Futurist signals</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Social momentum vs LLM curiosity, sized by confidence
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
                dataKey="socialMomentum" 
                name="Social Momentum"
                domain={[0, 100]}
                label={{ value: "Social momentum", position: "insideBottom", offset: -10 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis 
                type="number" 
                dataKey="llmCuriosity" 
                name="LLM Curiosity"
                domain={[0, 100]}
                label={{ value: "LLM curiosity", angle: -90, position: "insideLeft" }}
                stroke="hsl(var(--muted-foreground))"
              />
              <ZAxis 
                type="number" 
                dataKey="confidence" 
                range={[50, 400]} 
                name="Confidence"
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{payload[0].payload.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Social: {payload[0].payload.socialMomentum}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          LLM: {payload[0].payload.llmCuriosity}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Confidence: {payload[0].payload.confidence}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Scatter 
                data={data} 
                fill="hsl(var(--primary))" 
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
