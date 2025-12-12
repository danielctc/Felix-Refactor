import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";
import { TrendingUp, AlertCircle, BookOpen, Users, Lightbulb } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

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

interface BenchmarkData {
  technology: string;
  introduced: number;
  timeToInnovators: number;
  timeToEarlyAdopters: number;
  timeToEarlyMajority: number;
  timeToLateMajority: number;
  adoptionVelocity: string;
  peakYear: number;
  currentPenetration: number;
  dataPoints: Array<{ year: number; penetration: number }>;
}

interface BenchmarkAnalysis {
  primaryTechnology: BenchmarkData;
  benchmarks: BenchmarkData[];
  insights: {
    summary: string;
    mostSimilar: string;
    keyDifferences: string[];
    strategicImplications: string;
  };
}

interface AdoptionCurvesProps {
  analysis: AdoptionAnalysis;
  benchmarkAnalysis?: BenchmarkAnalysis;
  title?: string;
  description?: string;
}

// Unified chart colors - classic report palette
const stageColors = {
  innovators: "#4285f4",    // Blue
  early_adopters: "#34a853", // Green
  early_majority: "#ea8c00", // Orange
  late_majority: "#9aa0a6",  // Grey
  laggards: "#fbbc04",       // Yellow
};

const stageLabels = {
  innovators: "Innovators",
  early_adopters: "Early Adopters",
  early_majority: "Early Majority",
  late_majority: "Late Majority",
  laggards: "Laggards",
};

const stageDescriptions = {
  innovators: {
    title: "Innovators (2.5%)",
    description: "Technology enthusiasts willing to take risks on new innovations",
    characteristics: ["Risk-takers", "Tech-savvy", "Early experimentation"],
    penetration: "0-2.5%"
  },
  early_adopters: {
    title: "Early Adopters (13.5%)",
    description: "Visionaries who see strategic advantages and aren't price-sensitive",
    characteristics: ["Opinion leaders", "Strategic thinkers", "Value-driven"],
    penetration: "2.5-16%"
  },
  early_majority: {
    title: "Early Majority (34%)",
    description: "Pragmatists who adopt after proven value and wait for mainstream acceptance",
    characteristics: ["Practical", "Evidence-driven", "Risk-averse"],
    penetration: "16-50%"
  },
  late_majority: {
    title: "Late Majority (34%)",
    description: "Conservatives who adopt out of necessity or peer pressure",
    characteristics: ["Skeptical", "Price-sensitive", "Reactive"],
    penetration: "50-84%"
  },
  laggards: {
    title: "Laggards (16%)",
    description: "Traditionalists resistant to change who adopt only when necessary",
    characteristics: ["Change-resistant", "Traditional", "Last movers"],
    penetration: "84-100%"
  }
};

// Custom tooltip component for detailed stage information
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  
  const data = payload[0].payload;
  const stageName = data.stage?.toLowerCase().replace(' ', '_') as keyof typeof stageDescriptions;
  const stageInfo = stageDescriptions[stageName];
  
  if (!stageInfo) {
    return (
      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
        <p className="text-sm font-medium text-foreground">{data.stage}</p>
        <p className="text-lg font-bold text-primary">{data.value?.toFixed(1)}%</p>
      </div>
    );
  }
  
  return (
    <div className="bg-popover border border-border rounded-lg p-4 shadow-xl max-w-xs">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-foreground">{stageInfo.title}</p>
          <Badge variant="outline" className="text-xs">
            {stageInfo.penetration}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {stageInfo.description}
        </p>
        <div className="pt-2 border-t border-border">
          <p className="text-xs font-medium text-muted-foreground mb-1">Key Traits:</p>
          <div className="flex flex-wrap gap-1">
            {stageInfo.characteristics.map((trait, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {trait}
              </Badge>
            ))}
          </div>
        </div>
        {data.year && (
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Estimated Year: <span className="font-medium text-foreground">{data.year}</span>
            </p>
          </div>
        )}
        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Adoption Level: <span className="text-base font-bold text-primary">{data.value?.toFixed(1)}%</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export function AdoptionCurves({ analysis, benchmarkAnalysis, title, description }: AdoptionCurvesProps) {
  const currentStageColor = stageColors[analysis.currentStage];
  const currentStageIndex = analysis.dataPoints.sCurve.findIndex(
    d => d.stage.toLowerCase().replace(' ', '_') === analysis.currentStage
  );

  // Benchmark colors - unified palette
  const benchmarkColors = [
    "#34a853", // Green
    "#ea8c00", // Orange
    "#9aa0a6", // Grey
    "#fbbc04", // Yellow
    "#4285f4", // Blue
  ];

  return (
    <div className="space-y-8">
      {/* Educational Context - Innovation Theory */}
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20 rounded-xl shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <BookOpen className="h-5 w-5 text-primary" />
            Understanding Technology Adoption: Innovation Theory
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="s-curve" className="border-primary/20">
              <AccordionTrigger className="text-left hover:text-primary">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="font-semibold">The S-Curve: Technology Lifecycle</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground space-y-3 pt-4">
                <p className="leading-relaxed">
                  The <span className="font-semibold text-foreground">S-Curve</span> (or Sigmoid Curve) represents the cumulative adoption of a technology over time. It shows how innovations progress through distinct phases:
                </p>
                <ul className="space-y-2 pl-4">
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">1.</span>
                    <div>
                      <span className="font-medium text-foreground">Slow Start (Introduction):</span> Early experimentation with low adoption as pioneers test the technology. High costs, uncertain value, and technical challenges limit uptake.
                    </div>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">2.</span>
                    <div>
                      <span className="font-medium text-foreground">Rapid Growth (Growth):</span> Mainstream adoption accelerates as value becomes proven, prices drop, and supporting ecosystems mature. This is the "tipping point."
                    </div>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">3.</span>
                    <div>
                      <span className="font-medium text-foreground">Saturation (Maturity):</span> Growth slows as the market becomes saturated. Most potential adopters have already integrated the technology. Competition shifts to optimization and incremental improvements.
                    </div>
                  </li>
                </ul>
                <p className="text-sm italic border-l-2 border-primary/50 pl-3 py-1">
                  Organisations can use S-Curve positioning to make strategic timing decisions—entering too early risks wasted investment, while entering too late means missed opportunities.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="diffusion" className="border-primary/20">
              <AccordionTrigger className="text-left hover:text-primary">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="font-semibold">Diffusion of Innovation Theory</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground space-y-3 pt-4">
                <p className="leading-relaxed">
                  Developed by sociologist Everett Rogers in 1962, <span className="font-semibold text-foreground">Diffusion of Innovation Theory</span> explains how new ideas and technologies spread through populations. It identifies five adopter categories based on psychological and behavioral traits:
                </p>
                <div className="grid gap-3">
                  {Object.entries(stageDescriptions).map(([key, info]) => (
                    <div key={key} className="bg-card/50 border border-border rounded-lg p-3">
                      <div className="flex items-start gap-2 mb-2">
                        <div 
                          className="w-3 h-3 rounded-full mt-1 flex-shrink-0" 
                          style={{ backgroundColor: stageColors[key as keyof typeof stageColors] }}
                        />
                        <div className="flex-1">
                          <p className="font-semibold text-foreground">{info.title}</p>
                          <p className="text-sm mt-1">{info.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm italic border-l-2 border-primary/50 pl-3 py-1">
                  Understanding which adopter category represents your target market is crucial for positioning, messaging, and go-to-market strategy.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bell-curve" className="border-primary/20">
              <AccordionTrigger className="text-left hover:text-primary">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  <span className="font-semibold">The Innovation Bell Curve: Adoption Velocity</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground space-y-3 pt-4">
                <p className="leading-relaxed">
                  The <span className="font-semibold text-foreground">Bell Curve</span> (or Normal Distribution) visualizes the <strong>rate of adoption</strong> rather than cumulative totals. It shows <em>when</em> different adopter groups enter the market:
                </p>
                <ul className="space-y-2 pl-4">
                  <li className="flex gap-2">
                    <span className="text-primary">•</span>
                    <div>
                      <span className="font-medium text-foreground">Peak of the Curve:</span> Represents maximum adoption velocity—when the largest number of new adopters enter simultaneously (typically Early and Late Majority).
                    </div>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">•</span>
                    <div>
                      <span className="font-medium text-foreground">Left Tail:</span> Innovators and Early Adopters—small numbers but crucial for establishing market validation and generating momentum.
                    </div>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary">•</span>
                    <div>
                      <span className="font-medium text-foreground">Right Tail:</span> Laggards—the final adopters who join only when alternatives disappear or external pressure mounts.
                    </div>
                  </li>
                </ul>
                <p className="leading-relaxed mt-3">
                  The bell curve's shape reveals adoption momentum. A steep, narrow curve indicates rapid mainstream adoption (disruptive innovation), while a flat, wide curve suggests slow, steady adoption (incremental innovation).
                </p>
                <div className="bg-primary/10 border border-primary/30 rounded-lg p-3 mt-3">
                  <p className="text-sm font-medium text-foreground mb-1">📊 Strategic Insight:</p>
                  <p className="text-sm">
                    The gap between Early Adopters and Early Majority (the "chasm") is where many innovations fail. Crossing this chasm requires shifting from visionary-focused to pragmatist-focused messaging and value propositions.
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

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
          <Card className="p-4 bg-card/50 border-border rounded-xl shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Maturity Score</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.maturityScore}%</p>
          </Card>
          <Card className="p-4 bg-card/50 border-border rounded-xl shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Confidence</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.stageConfidence}%</p>
          </Card>
          <Card className="p-4 bg-card/50 border-border rounded-xl shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Market Penetration</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{analysis.marketPenetration}%</p>
          </Card>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-8">
        {/* S-Curve with Benchmarks */}
        <Card className="p-8 bg-card border-border rounded-xl shadow-lg pdf-break-before pdf-no-break" data-pdf-chart="adoption-s-curve">
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-foreground">Technology Adoption S-Curve</h3>
            {benchmarkAnalysis && (
              <p className="text-sm text-muted-foreground mt-1">
                Comparing {analysis.technology} against industry benchmarks
              </p>
            )}
          </div>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={analysis.dataPoints.sCurve} margin={{ top: 20, right: 20, left: 80, bottom: 20 }}>
              <XAxis 
                dataKey="stage" 
                stroke="#9ca3af"
                fontSize={12}
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                stroke="#9ca3af"
                fontSize={12}
                tick={{ fill: "#6b7280" }}
                label={{ value: 'Market Penetration (%)', angle: -90, position: 'left', dx: -15, style: { fill: '#6b7280' } }}
              />
              <Tooltip content={<CustomTooltip />} />
              
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#4285f4" 
                strokeWidth={3} 
                dot={false}
                name={analysis.technology}
              />
              
              {currentStageIndex >= 0 && (
                <ReferenceDot
                  x={analysis.dataPoints.sCurve[currentStageIndex].stage}
                  y={analysis.dataPoints.sCurve[currentStageIndex].value}
                  r={8}
                  fill={currentStageColor}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
          
          {benchmarkAnalysis && (
            <div className="mt-6 space-y-3">
              <div className="flex flex-wrap gap-3">
                <Badge variant="default" className="text-xs">
                  {analysis.technology} (Primary)
                </Badge>
                {benchmarkAnalysis.benchmarks.map((benchmark, idx) => (
                  <Badge 
                    key={benchmark.technology} 
                    variant="outline" 
                    className="text-xs"
                    style={{ borderColor: benchmarkColors[idx % benchmarkColors.length] }}
                  >
                    {benchmark.technology}
                  </Badge>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {benchmarkAnalysis.insights.summary}
              </p>
            </div>
          )}
          
          {!benchmarkAnalysis && (
            <p className="text-sm text-muted-foreground mt-4">
              Cumulative adoption over time showing market saturation trajectory
            </p>
          )}
        </Card>

        {/* Bell Curve */}
        <Card className="p-8 bg-card border-border rounded-xl shadow-lg pdf-break-before pdf-no-break" data-pdf-chart="adoption-bell-curve">
          <h3 className="text-xl font-semibold mb-6 text-foreground">Adoption Rate Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analysis.dataPoints.bellCurve} margin={{ top: 20, right: 20, left: 80, bottom: 20 }}>
              <XAxis 
                dataKey="stage" 
                stroke="#9ca3af"
                fontSize={12}
                tick={{ fill: "#6b7280" }}
              />
              <YAxis 
                stroke="#9ca3af"
                fontSize={12}
                tick={{ fill: "#6b7280" }}
                label={{ value: 'Adoption Rate (%)', angle: -90, position: 'left', dx: -15, style: { fill: '#6b7280' } }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="basis" 
                dataKey="value" 
                stroke="#34a853" 
                strokeWidth={3} 
                dot={false}
              />
              {currentStageIndex >= 0 && (
                <ReferenceDot
                  x={analysis.dataPoints.bellCurve[currentStageIndex].stage}
                  y={analysis.dataPoints.bellCurve[currentStageIndex].value}
                  r={8}
                  fill={currentStageColor}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-muted-foreground mt-4">
            Rate of new adopters joining at each stage (bell curve)
          </p>
        </Card>
      </div>

      {/* Benchmark Insights */}
      {benchmarkAnalysis && (
        <Card className="p-6 bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Comparative Benchmark Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-semibold text-sm text-muted-foreground mb-2">Most Similar</h4>
                <p className="text-foreground">{benchmarkAnalysis.insights.mostSimilar}</p>
              </div>
              <div>
                <h4 className="font-semibold text-sm text-muted-foreground mb-2">Strategic Implications</h4>
                <p className="text-foreground text-sm">{benchmarkAnalysis.insights.strategicImplications}</p>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-sm text-muted-foreground mb-2">Key Differences</h4>
              <ul className="space-y-1">
                {benchmarkAnalysis.insights.keyDifferences.map((diff, idx) => (
                  <li key={idx} className="text-sm text-foreground flex gap-2">
                    <span className="text-primary">•</span>
                    <span>{diff}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Timeline Comparison Table */}
            <div className="mt-6">
              <h4 className="font-semibold text-sm text-muted-foreground mb-3">Adoption Timeline Comparison</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-3 font-medium text-muted-foreground">Technology</th>
                      <th className="text-right py-2 px-3 font-medium text-muted-foreground">To 2.5%</th>
                      <th className="text-right py-2 px-3 font-medium text-muted-foreground">To 16%</th>
                      <th className="text-right py-2 px-3 font-medium text-muted-foreground">To 50%</th>
                      <th className="text-right py-2 px-3 font-medium text-muted-foreground">Velocity</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border bg-primary/5">
                      <td className="py-2 px-3 font-semibold text-foreground">{benchmarkAnalysis.primaryTechnology.technology}</td>
                      <td className="text-right py-2 px-3">{benchmarkAnalysis.primaryTechnology.timeToInnovators}y</td>
                      <td className="text-right py-2 px-3">{benchmarkAnalysis.primaryTechnology.timeToEarlyAdopters}y</td>
                      <td className="text-right py-2 px-3">{benchmarkAnalysis.primaryTechnology.timeToEarlyMajority}y</td>
                      <td className="text-right py-2 px-3">
                        <Badge variant="secondary" className="text-xs">
                          {benchmarkAnalysis.primaryTechnology.adoptionVelocity}
                        </Badge>
                      </td>
                    </tr>
                    {benchmarkAnalysis.benchmarks.map((benchmark) => (
                      <tr key={benchmark.technology} className="border-b border-border">
                        <td className="py-2 px-3 text-muted-foreground">{benchmark.technology}</td>
                        <td className="text-right py-2 px-3 text-muted-foreground">{benchmark.timeToInnovators}y</td>
                        <td className="text-right py-2 px-3 text-muted-foreground">{benchmark.timeToEarlyAdopters}y</td>
                        <td className="text-right py-2 px-3 text-muted-foreground">{benchmark.timeToEarlyMajority}y</td>
                        <td className="text-right py-2 px-3">
                          <Badge variant="outline" className="text-xs">
                            {benchmark.adoptionVelocity}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
