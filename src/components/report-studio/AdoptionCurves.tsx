import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";
import { TrendingUp, AlertCircle } from "lucide-react";

interface AdoptionAnalysis {
  technology: string;
  currentStage: 'innovators' | 'early_adopters' | 'early_majority' | 'late_majority' | 'laggards';
  stageConfidence: number;
  maturityScore: number;
  adoptionVelocity: 'slow' | 'moderate' | 'rapid';
  marketPenetration: number;
  indicators: {
    innovationSignals: string[];
    marketSignals: string[];
    competitiveSignals: string[];
  };
  reasoning: string;
  dataPoints: {
    sCurve: Array<{ stage: string; value: number; year?: number }>;
    bellCurve: Array<{ stage: string; value: number; year?: number }>;
  };
}

interface AdoptionCurvesProps {
  analysis: AdoptionAnalysis;
  title?: string;
  description?: string;
}

const stageColors = {
  innovators: "hsl(var(--chart-1))",
  early_adopters: "hsl(var(--chart-2))",
  early_majority: "hsl(var(--chart-3))",
  late_majority: "hsl(var(--chart-4))",
  laggards: "hsl(var(--chart-5))",
};

const stageLabels = {
  innovators: "Innovators",
  early_adopters: "Early Adopters",
  early_majority: "Early Majority",
  late_majority: "Late Majority",
  laggards: "Laggards",
};

export function AdoptionCurves({ analysis, title, description }: AdoptionCurvesProps) {
  const currentStageColor = stageColors[analysis.currentStage];
  const currentStageIndex = analysis.dataPoints.sCurve.findIndex(
    d => d.stage.toLowerCase().replace(' ', '_') === analysis.currentStage
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">
              {title || `${analysis.technology} Adoption Analysis`}
            </h2>
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
          </div>
          <Badge 
            variant="outline" 
            className="text-lg px-4 py-2"
            style={{ borderColor: currentStageColor, color: currentStageColor }}
          >
            {stageLabels[analysis.currentStage]}
          </Badge>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 bg-card/50 border-border">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Maturity Score</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.maturityScore}%</p>
          </Card>
          <Card className="p-4 bg-card/50 border-border">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Confidence</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.stageConfidence}%</p>
          </Card>
          <Card className="p-4 bg-card/50 border-border">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Market Penetration</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.marketPenetration}%</p>
          </Card>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* S-Curve */}
        <Card className="p-8 bg-card border-border">
          <h3 className="text-xl font-semibold mb-6 text-foreground">Technology Adoption S-Curve</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analysis.dataPoints.sCurve}>
              <XAxis 
                dataKey="stage" 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  color: 'hsl(var(--foreground))'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="hsl(var(--primary))" 
                strokeWidth={3} 
                dot={false}
              />
              {currentStageIndex >= 0 && (
                <ReferenceDot
                  x={analysis.dataPoints.sCurve[currentStageIndex].stage}
                  y={analysis.dataPoints.sCurve[currentStageIndex].value}
                  r={8}
                  fill={currentStageColor}
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-muted-foreground mt-4">
            Cumulative adoption over time showing market saturation trajectory
          </p>
        </Card>

        {/* Bell Curve */}
        <Card className="p-8 bg-card border-border">
          <h3 className="text-xl font-semibold mb-6 text-foreground">Adoption Rate Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analysis.dataPoints.bellCurve}>
              <XAxis 
                dataKey="stage" 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  color: 'hsl(var(--foreground))'
                }}
              />
              <Line 
                type="basis" 
                dataKey="value" 
                stroke="hsl(var(--chart-2))" 
                strokeWidth={3} 
                dot={false}
              />
              {currentStageIndex >= 0 && (
                <ReferenceDot
                  x={analysis.dataPoints.bellCurve[currentStageIndex].stage}
                  y={analysis.dataPoints.bellCurve[currentStageIndex].value}
                  r={8}
                  fill={currentStageColor}
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-muted-foreground mt-4">
            Rate of adoption showing current momentum and velocity
          </p>
        </Card>
      </div>

      {/* AI Insights */}
      <Card className="p-8 bg-card/50 border-border space-y-6">
        <h3 className="text-xl font-semibold text-foreground">AI Analysis Insights</h3>
        
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Adoption Velocity</h4>
            <Badge variant="outline" className="text-base px-4 py-1">
              {analysis.adoptionVelocity.charAt(0).toUpperCase() + analysis.adoptionVelocity.slice(1)}
            </Badge>
          </div>

          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Innovation Signals</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.indicators.innovationSignals.map((signal, idx) => (
                <Badge key={idx} variant="secondary" className="text-sm">
                  {signal}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Market Signals</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.indicators.marketSignals.map((signal, idx) => (
                <Badge key={idx} variant="secondary" className="text-sm">
                  {signal}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Competitive Signals</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.indicators.competitiveSignals.map((signal, idx) => (
                <Badge key={idx} variant="secondary" className="text-sm">
                  {signal}
                </Badge>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">AI Reasoning</h4>
            <p className="text-foreground leading-relaxed">
              {analysis.reasoning}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
