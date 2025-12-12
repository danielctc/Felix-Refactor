import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface FeaturePriorityGridProps {
  data: Array<{
    feature?: string;
    name?: string;
    label?: string;
    importance?: number;
    x?: number;
    delight?: number;
    y?: number;
  }>;
  title?: string;
}

export function FeaturePriorityGrid({ data, title = "Feature Priority Grid" }: FeaturePriorityGridProps) {
  const normalizedData = (data || []).map(item => ({
    feature: item.feature || item.name || item.label || 'Unknown',
    importance: item.importance ?? item.x ?? 0,
    delight: item.delight ?? item.y ?? 0,
  }));

  if (!data || data.length === 0) {
    return (
      <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center h-[260px] text-muted-foreground">
            <p className="text-sm">No feature data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden" data-pdf-chart="feature-priority-grid">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent border-b border-border/30">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="mb-4">
          <h3 className="text-base font-semibold tracking-tight">Importance vs Delight</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-snug">
            Feature prioritization based on user needs and satisfaction
          </p>
        </div>
        <div className="w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 30, bottom: 50, left: 70 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                type="number" 
                dataKey="importance" 
                name="Importance"
                domain={[0, 100]}
                label={{ value: "Importance", position: "insideBottom", offset: -10, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <YAxis 
                type="number" 
                dataKey="delight" 
                name="Delight"
                domain={[0, 100]}
                label={{ value: "User delight", angle: -90, position: "left", dx: -15, className: "fill-muted-foreground" }}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                fontSize={12}
              />
              <Tooltip 
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="font-semibold text-foreground">{payload[0].payload.feature}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Importance: <span className="font-medium text-foreground">{payload[0].payload.importance}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Delight: <span className="font-medium text-foreground">{payload[0].payload.delight}</span>
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine x={50} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <ReferenceLine y={50} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <Scatter data={normalizedData} fill="hsl(var(--primary))" shape="circle" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
