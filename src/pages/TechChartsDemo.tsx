import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { TechFitMap } from "@/components/report-studio/TechFitMap";
import { SignalCurve } from "@/components/report-studio/SignalCurve";
import { CapabilityLadder } from "@/components/report-studio/CapabilityLadder";
import { ValueMap } from "@/components/report-studio/ValueMap";
import { FeaturePriorityGrid } from "@/components/report-studio/FeaturePriorityGrid";
import { SignalHorizon } from "@/components/report-studio/SignalHorizon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { RefreshCw } from "lucide-react";

export default function TechChartsDemo() {
  // TechFit Map data
  const [techFitData, setTechFitData] = useState([
    { vendor: "Vendor A", x: 82, y: 91 },
    { vendor: "Vendor B", x: 68, y: 74 },
    { vendor: "Vendor C", x: 45, y: 63 },
    { vendor: "Vendor D", x: 30, y: 40 },
    { vendor: "Vendor E", x: 60, y: 35 },
  ]);

  // Signal Curve data
  const [signalCurveData, setSignalCurveData] = useState([
    { stage: "Early experiments", t: 0, value: 5 },
    { stage: "", t: 1, value: 15 },
    { stage: "Fast climb", t: 2, value: 40 },
    { stage: "", t: 3, value: 70 },
    { stage: "Peak excitement", t: 4, value: 95 },
    { stage: "Reality check", t: 5, value: 40 },
    { stage: "", t: 6, value: 30 },
    { stage: "Productive rebuild", t: 7, value: 55 },
    { stage: "", t: 8, value: 70 },
    { stage: "Stable use", t: 9, value: 80 },
  ]);

  // Capability Ladder data
  const [capabilityData, setCapabilityData] = useState([
    { level: "Ad-hoc", score: 1 },
    { level: "Repeatable", score: 2 },
    { level: "Structured", score: 3 },
    { level: "Measured", score: 4 },
    { level: "Optimised", score: 5 },
  ]);

  // Value Map data
  const [valueMapData, setValueMapData] = useState([
    { name: "Option A", ease: 80, impact: 90, traction: 120 },
    { name: "Option B", ease: 60, impact: 75, traction: 80 },
    { name: "Option C", ease: 45, impact: 60, traction: 50 },
    { name: "Option D", ease: 30, impact: 80, traction: 40 },
    { name: "Option E", ease: 70, impact: 55, traction: 70 },
  ]);

  // Feature Priority data
  const [featurePriorityData, setFeaturePriorityData] = useState([
    { feature: "Baseline login", importance: 90, delight: 10 },
    { feature: "Single sign-on", importance: 80, delight: 30 },
    { feature: "AI assistant", importance: 60, delight: 75 },
    { feature: "Theme options", importance: 40, delight: 40 },
    { feature: "Offline mode", importance: 55, delight: 65 },
  ]);

  // Signal Horizon data
  const [signalHorizonData, setSignalHorizonData] = useState([
    { name: "AI editing agents", socialMomentum: 88, llmCuriosity: 92, confidence: 130 },
    { name: "Generative video", socialMomentum: 76, llmCuriosity: 85, confidence: 115 },
    { name: "Local-first notebooks", socialMomentum: 48, llmCuriosity: 78, confidence: 95 },
    { name: "Synthetic data", socialMomentum: 55, llmCuriosity: 60, confidence: 90 },
    { name: "Spatial collaboration", socialMomentum: 70, llmCuriosity: 40, confidence: 80 },
  ]);

  const [multiplier, setMultiplier] = useState([1]);

  const randomizeData = () => {
    const mult = multiplier[0];
    
    setTechFitData(prev => prev.map(item => ({
      ...item,
      x: Math.min(100, Math.max(0, item.x + (Math.random() - 0.5) * 20 * mult)),
      y: Math.min(100, Math.max(0, item.y + (Math.random() - 0.5) * 20 * mult))
    })));

    setValueMapData(prev => prev.map(item => ({
      ...item,
      ease: Math.min(100, Math.max(0, item.ease + (Math.random() - 0.5) * 20 * mult)),
      impact: Math.min(100, Math.max(0, item.impact + (Math.random() - 0.5) * 20 * mult)),
      traction: Math.min(150, Math.max(40, item.traction + (Math.random() - 0.5) * 30 * mult))
    })));

    setFeaturePriorityData(prev => prev.map(item => ({
      ...item,
      importance: Math.min(100, Math.max(0, item.importance + (Math.random() - 0.5) * 20 * mult)),
      delight: Math.min(100, Math.max(0, item.delight + (Math.random() - 0.5) * 20 * mult))
    })));

    setSignalHorizonData(prev => prev.map(item => ({
      ...item,
      socialMomentum: Math.min(100, Math.max(0, item.socialMomentum + (Math.random() - 0.5) * 20 * mult)),
      llmCuriosity: Math.min(100, Math.max(0, item.llmCuriosity + (Math.random() - 0.5) * 20 * mult)),
      confidence: Math.min(150, Math.max(50, item.confidence + (Math.random() - 0.5) * 30 * mult))
    })));
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Technology Comparison Charts Demo"
        description="Interactive showcase of all technology analysis chart components"
      >
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Interactive Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Randomization Intensity: {multiplier[0].toFixed(1)}x</Label>
              <Slider
                value={multiplier}
                onValueChange={setMultiplier}
                min={0.5}
                max={2}
                step={0.1}
                className="w-full"
              />
            </div>
            <Button onClick={randomizeData} className="w-full">
              <RefreshCw className="mr-2 h-4 w-4" />
              Randomize Chart Data
            </Button>
          </CardContent>
        </Card>

        <Tabs defaultValue="techfit" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
            <TabsTrigger value="techfit">TechFit Map</TabsTrigger>
            <TabsTrigger value="signal">Signal Curve</TabsTrigger>
            <TabsTrigger value="capability">Capability</TabsTrigger>
            <TabsTrigger value="value">Value Map</TabsTrigger>
            <TabsTrigger value="feature">Features</TabsTrigger>
            <TabsTrigger value="horizon">Signal Horizon</TabsTrigger>
          </TabsList>

          <TabsContent value="techfit" className="space-y-4">
            <TechFitMap
              data={techFitData}
              xLabel="Customer proof"
              yLabel="Execution strength"
              title="TechFit Map - Vendor Positioning"
            />
            <Card>
              <CardHeader>
                <CardTitle>About TechFit Map</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Score vendors on customer proof and execution strength.
                </p>
                <p>
                  <strong>Use Case:</strong> Compare technology vendors based on their market validation
                  (customer proof) and operational capabilities (execution strength).
                </p>
                <p>
                  <strong>Data Source:</strong> Can be powered by Perplexity AI via the analyze-techfit
                  edge function.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="signal" className="space-y-4">
            <SignalCurve
              data={signalCurveData}
              theme="AI Technology"
              title="Signal Curve - Expectation Timeline"
            />
            <Card>
              <CardHeader>
                <CardTitle>About Signal Curve</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Track how expectations change for a technology theme over time.
                </p>
                <p>
                  <strong>Use Case:</strong> Visualize the hype cycle of emerging technologies, from early
                  experiments through peak excitement to stable adoption.
                </p>
                <p>
                  <strong>Data Source:</strong> Can be powered by Perplexity AI via the analyze-signal-curve
                  edge function.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="capability" className="space-y-4">
            <CapabilityLadder
              data={capabilityData}
              title="Capability Ladder - Maturity Levels"
            />
            <Card>
              <CardHeader>
                <CardTitle>About Capability Ladder</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Show progressive maturity stages from ad-hoc to optimized.
                </p>
                <p>
                  <strong>Use Case:</strong> Assess organizational or technology maturity across standardized
                  capability levels.
                </p>
                <p>
                  <strong>Data Structure:</strong> Each level represents a stage of maturity with an
                  associated score.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="value" className="space-y-4">
            <ValueMap
              data={valueMapData}
              title="Value Map - Ease vs Impact"
            />
            <Card>
              <CardHeader>
                <CardTitle>About Value Map</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Analyze strategic options on ease of implementation vs business
                  impact.
                </p>
                <p>
                  <strong>Use Case:</strong> Prioritize initiatives by plotting them on a 2D grid, with
                  bubble size representing market traction.
                </p>
                <p>
                  <strong>Data Source:</strong> Can be powered by Perplexity AI via the analyze-value-map
                  edge function.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feature" className="space-y-4">
            <FeaturePriorityGrid
              data={featurePriorityData}
              title="Feature Priority Grid"
            />
            <Card>
              <CardHeader>
                <CardTitle>About Feature Priority Grid</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Prioritize product features based on importance vs user delight.
                </p>
                <p>
                  <strong>Use Case:</strong> Balance must-have features (high importance) with
                  differentiators (high delight) in product planning.
                </p>
                <p>
                  <strong>Quadrants:</strong> Top-right = critical delighters, bottom-left = nice-to-haves.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="horizon" className="space-y-4">
            <SignalHorizon
              data={signalHorizonData}
              title="Signal Horizon - Futurist Signals"
            />
            <Card>
              <CardHeader>
                <CardTitle>About Signal Horizon</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>Purpose:</strong> Plot emerging signals on social momentum vs LLM curiosity.
                </p>
                <p>
                  <strong>Use Case:</strong> Identify emerging technology trends by analyzing social media
                  buzz and AI model interest, with confidence shown as bubble size.
                </p>
                <p>
                  <strong>Innovation:</strong> Combines human social signals with AI model behavior to
                  predict technology adoption.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Integration with Perplexity AI</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              These charts can be powered by real-time data from Perplexity AI. Three edge functions
              are available:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>
                <strong>analyze-techfit:</strong> Analyzes vendors for customer proof and execution strength
              </li>
              <li>
                <strong>analyze-signal-curve:</strong> Generates expectation curves for technology themes
              </li>
              <li>
                <strong>analyze-value-map:</strong> Scores strategic options on ease, impact, and traction
              </li>
            </ul>
            <p className="mt-4">
              To use these functions, ensure the PERPLEXITY_API_KEY is configured in your Supabase secrets.
            </p>
          </CardContent>
        </Card>
      </DashboardPage>
    </DashboardLayout>
  );
}
