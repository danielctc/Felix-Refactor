import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface SignalHorizonProps {
  data: Array<{
    name?: string;
    signal?: string;
    socialMomentum?: number;
    momentum?: number;
    llmCuriosity?: number;
    curiosity?: number;
    confidence?: number;
  }>;
  title?: string;
}

export function SignalHorizon({ data, title = "Signal Horizon" }: SignalHorizonProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No signal data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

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
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                type="number" 
                dataKey="socialMomentum" 
                name="Social Momentum"
                domain={[0, 100]}
                label={{ value: "Social momentum", position: "insideBottom", offset: -10, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                type="number" 
                dataKey="llmCuriosity" 
                name="LLM Curiosity"
                domain={[0, 100]}
                label={{ value: "LLM curiosity", angle: -90, position: "left", dx: -15, fill: "#6b7280" }}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280" }}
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
                    const item = payload[0].payload;
                    const name = item.name || item.signal || 'Unknown';
                    const socialMomentum = item.socialMomentum ?? item.momentum ?? 0;
                    const llmCuriosity = item.llmCuriosity ?? item.curiosity ?? 0;
                    const confidence = item.confidence ?? 50;
                    
                    return (
                      <div className="bg-background border border-border rounded-lg p-2 shadow-lg">
                        <p className="font-semibold">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          Social: {socialMomentum}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          LLM: {llmCuriosity}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Confidence: {confidence}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Scatter 
                data={data.map(item => ({
                  name: item.name || item.signal,
                  socialMomentum: item.socialMomentum ?? item.momentum ?? 0,
                  llmCuriosity: item.llmCuriosity ?? item.curiosity ?? 0,
                  confidence: item.confidence ?? 50
                }))} 
                fill="#4285f4"
              />
            </ScatterChart>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
