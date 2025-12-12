import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface SignalHorizonProps {
  data: Array<{
    name?: string;
    signal?: string;
    label?: string;
    socialMomentum?: number;
    momentum?: number;
    x?: number;
    llmCuriosity?: number;
    curiosity?: number;
    y?: number;
    confidence?: number;
    value?: number;
  }>;
  title?: string;
}

export function SignalHorizon({ data, title = "Signal Horizon" }: SignalHorizonProps) {
  const normalizedData = (data || []).map(item => ({
    name: item.name || item.signal || item.label || 'Unknown',
    socialMomentum: item.socialMomentum ?? item.momentum ?? item.x ?? 0,
    llmCuriosity: item.llmCuriosity ?? item.curiosity ?? item.y ?? 0,
    confidence: item.confidence ?? item.value ?? 50,
  }));

  if (!data || data.length === 0) {
    return (
      <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20">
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
    <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent border-b border-border/30">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="mb-4">
          <h3 className="text-base font-semibold tracking-tight">Futurist signals</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Social momentum vs LLM curiosity, sized by confidence
          </p>
        </div>
        <div className="w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 30, bottom: 50, left: 70 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                type="number" 
                dataKey="socialMomentum" 
                name="Social Momentum"
                domain={[0, 100]}
                label={{ value: "Social momentum", position: "insideBottom", offset: -10, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <YAxis 
                type="number" 
                dataKey="llmCuriosity" 
                name="LLM Curiosity"
                domain={[0, 100]}
                label={{ value: "LLM curiosity", angle: -90, position: "left", dx: -15, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <ZAxis type="number" dataKey="confidence" range={[50, 400]} name="Confidence" />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold text-foreground">{item.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Social: <span className="font-medium text-foreground">{item.socialMomentum}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          LLM: <span className="font-medium text-foreground">{item.llmCuriosity}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Confidence: <span className="font-medium text-foreground">{item.confidence}</span>
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Scatter data={normalizedData} fill="hsl(var(--primary))" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
