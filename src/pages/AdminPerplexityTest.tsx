import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Play, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { TechFitMap } from "@/components/report-studio/TechFitMap";
import { SignalCurve } from "@/components/report-studio/SignalCurve";
import { ValueMap } from "@/components/report-studio/ValueMap";
import { CapabilityLadder } from "@/components/report-studio/CapabilityLadder";
import { FeaturePriorityGrid } from "@/components/report-studio/FeaturePriorityGrid";
import { SignalHorizon } from "@/components/report-studio/SignalHorizon";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

export default function AdminPerplexityTest() {
  useRequireAdmin();

  // TechFit state
  const [techFitVendors, setTechFitVendors] = useState("Microsoft Azure, AWS, Google Cloud");
  const [techFitContext, setTechFitContext] = useState("");
  const [techFitLoading, setTechFitLoading] = useState(false);
  const [techFitResults, setTechFitResults] = useState<any>(null);
  const [techFitError, setTechFitError] = useState<string | null>(null);

  // Signal Curve state
  const [signalTheme, setSignalTheme] = useState("Generative AI");
  const [signalRegion, setSignalRegion] = useState("Global");
  const [signalTimeWindow, setSignalTimeWindow] = useState("5");
  const [signalLoading, setSignalLoading] = useState(false);
  const [signalResults, setSignalResults] = useState<any>(null);
  const [signalError, setSignalError] = useState<string | null>(null);

  // Value Map state
  const [valueOptions, setValueOptions] = useState("AI Integration, Cloud Migration, DevOps Automation");
  const [valueContext, setValueContext] = useState("");
  const [valueLoading, setValueLoading] = useState(false);
  const [valueResults, setValueResults] = useState<any>(null);
  const [valueError, setValueError] = useState<string | null>(null);

  // Capability Ladder state
  const [capabilityList, setCapabilityList] = useState("API Management, CI/CD, Infrastructure as Code");
  const [capabilityContext, setCapabilityContext] = useState("");
  const [capabilityLoading, setCapabilityLoading] = useState(false);
  const [capabilityResults, setCapabilityResults] = useState<any>(null);
  const [capabilityError, setCapabilityError] = useState<string | null>(null);

  // Feature Priority state
  const [featureList, setFeatureList] = useState("Real-time collaboration, Offline mode, Dark theme");
  const [featureContext, setFeatureContext] = useState("");
  const [featureLoading, setFeatureLoading] = useState(false);
  const [featureResults, setFeatureResults] = useState<any>(null);
  const [featureError, setFeatureError] = useState<string | null>(null);

  // Signal Horizon state
  const [horizonSignals, setHorizonSignals] = useState("Quantum Computing, Edge AI, Web3");
  const [horizonContext, setHorizonContext] = useState("");
  const [horizonLoading, setHorizonLoading] = useState(false);
  const [horizonResults, setHorizonResults] = useState<any>(null);
  const [horizonError, setHorizonError] = useState<string | null>(null);

  const testTechFit = async () => {
    setTechFitLoading(true);
    setTechFitError(null);
    setTechFitResults(null);

    try {
      const vendors = techFitVendors.split(",").map(v => v.trim()).filter(v => v);
      
      if (vendors.length === 0) {
        throw new Error("Please enter at least one vendor");
      }

      const { data, error } = await supabase.functions.invoke("analyze-techfit", {
        body: {
          vendors,
          context: techFitContext || undefined,
        },
      });

      if (error) throw error;

      if (!data || !data.vendors) {
        throw new Error("Invalid response from API");
      }

      setTechFitResults(data);
      toast.success("TechFit analysis complete!");
    } catch (error: any) {
      console.error("TechFit error:", error);
      const errorMessage = error.message || "Failed to analyse vendors";
      setTechFitError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setTechFitLoading(false);
    }
  };

  const testSignalCurve = async () => {
    setSignalLoading(true);
    setSignalError(null);
    setSignalResults(null);

    try {
      if (!signalTheme.trim()) {
        throw new Error("Please enter a technology theme");
      }

      const { data, error } = await supabase.functions.invoke("analyze-signal-curve", {
        body: {
          theme: signalTheme,
          region: signalRegion,
          timeWindow: signalTimeWindow,
        },
      });

      if (error) throw error;

      if (!data || !data.points) {
        throw new Error("Invalid response from API");
      }

      setSignalResults(data);
      toast.success("Signal curve analysis complete!");
    } catch (error: any) {
      console.error("Signal curve error:", error);
      const errorMessage = error.message || "Failed to analyse signal";
      setSignalError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setSignalLoading(false);
    }
  };

  const testValueMap = async () => {
    setValueLoading(true);
    setValueError(null);
    setValueResults(null);

    try {
      const options = valueOptions.split(",").map(o => o.trim()).filter(o => o);
      
      if (options.length === 0) {
        throw new Error("Please enter at least one strategic option");
      }

      const { data, error } = await supabase.functions.invoke("analyze-value-map", {
        body: {
          options,
          context: valueContext || undefined,
        },
      });

      if (error) throw error;

      if (!data || !data.options) {
        throw new Error("Invalid response from API");
      }

      setValueResults(data);
      toast.success("Value map analysis complete!");
    } catch (error: any) {
      console.error("Value map error:", error);
      const errorMessage = error.message || "Failed to analyse options";
      setValueError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setValueLoading(false);
    }
  };

  const testCapabilityLadder = async () => {
    setCapabilityLoading(true);
    setCapabilityError(null);
    setCapabilityResults(null);

    try {
      const capabilities = capabilityList.split(",").map(c => c.trim()).filter(c => c);
      
      if (capabilities.length === 0) {
        throw new Error("Please enter at least one capability");
      }

      const { data, error } = await supabase.functions.invoke("analyze-capability-ladder", {
        body: {
          capabilities,
          context: capabilityContext || undefined,
        },
      });

      if (error) throw error;

      if (!data || !data.capabilities) {
        throw new Error("Invalid response from API");
      }

      setCapabilityResults(data);
      toast.success("Capability ladder analysis complete!");
    } catch (error: any) {
      console.error("Capability ladder error:", error);
      const errorMessage = error.message || "Failed to analyse capabilities";
      setCapabilityError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setCapabilityLoading(false);
    }
  };

  const testFeaturePriority = async () => {
    setFeatureLoading(true);
    setFeatureError(null);
    setFeatureResults(null);

    try {
      const features = featureList.split(",").map(f => f.trim()).filter(f => f);
      
      if (features.length === 0) {
        throw new Error("Please enter at least one feature");
      }

      const { data, error } = await supabase.functions.invoke("analyze-feature-priority", {
        body: {
          features,
          context: featureContext || undefined,
        },
      });

      if (error) throw error;

      if (!data || !data.features) {
        throw new Error("Invalid response from API");
      }

      setFeatureResults(data);
      toast.success("Feature priority analysis complete!");
    } catch (error: any) {
      console.error("Feature priority error:", error);
      const errorMessage = error.message || "Failed to analyse features";
      setFeatureError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setFeatureLoading(false);
    }
  };

  const testSignalHorizon = async () => {
    setHorizonLoading(true);
    setHorizonError(null);
    setHorizonResults(null);

    try {
      const signals = horizonSignals.split(",").map(s => s.trim()).filter(s => s);
      
      if (signals.length === 0) {
        throw new Error("Please enter at least one signal");
      }

      const { data, error } = await supabase.functions.invoke("analyze-signal-horizon", {
        body: {
          signals,
          context: horizonContext || undefined,
        },
      });

      if (error) throw error;

      if (!data || !data.signals) {
        throw new Error("Invalid response from API");
      }

      setHorizonResults(data);
      toast.success("Signal horizon analysis complete!");
    } catch (error: any) {
      console.error("Signal horizon error:", error);
      const errorMessage = error.message || "Failed to analyse signals";
      setHorizonError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setHorizonLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage title="Perplexity AI Testing">
        <Tabs defaultValue="techfit" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="techfit">TechFit</TabsTrigger>
            <TabsTrigger value="signal">Signal Curve</TabsTrigger>
            <TabsTrigger value="value">Value Map</TabsTrigger>
            <TabsTrigger value="capability">Capability</TabsTrigger>
            <TabsTrigger value="feature">Feature</TabsTrigger>
            <TabsTrigger value="horizon">Horizon</TabsTrigger>
          </TabsList>

          {/* TechFit Map */}
          <TabsContent value="techfit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>TechFit Map Analysis</CardTitle>
                <CardDescription>
                  Analyse vendors on customer proof vs execution
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="techfit-vendors">Vendors (comma-separated)</Label>
                  <Input
                    id="techfit-vendors"
                    value={techFitVendors}
                    onChange={(e) => setTechFitVendors(e.target.value)}
                    placeholder="e.g. Microsoft Azure, AWS, Google Cloud"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="techfit-context">Context (optional)</Label>
                  <Textarea
                    id="techfit-context"
                    value={techFitContext}
                    onChange={(e) => setTechFitContext(e.target.value)}
                    placeholder="Additional context for the analysis..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={testTechFit}
                  disabled={techFitLoading}
                  className="w-full"
                >
                  {techFitLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run TechFit Analysis
                    </>
                  )}
                </Button>

                {techFitError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{techFitError}</AlertDescription>
                  </Alert>
                )}

                {techFitResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {techFitResults.vendors.length} vendors
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <TechFitMap
                        data={techFitResults.vendors.map((v: any) => ({
                          vendor: v.name,
                          x: v.customer_proof,
                          y: v.execution_strength,
                        }))}
                        xLabel={techFitResults.axis.x_label}
                        yLabel={techFitResults.axis.y_label}
                        title="TechFit Analysis Results"
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Signal Curve */}
          <TabsContent value="signal" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Signal Curve Analysis</CardTitle>
                <CardDescription>
                  Track expectation changes over time for a technology theme
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signal-theme">Technology Theme</Label>
                  <Input
                    id="signal-theme"
                    value={signalTheme}
                    onChange={(e) => setSignalTheme(e.target.value)}
                    placeholder="e.g. Generative AI"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="signal-region">Region</Label>
                    <Input
                      id="signal-region"
                      value={signalRegion}
                      onChange={(e) => setSignalRegion(e.target.value)}
                      placeholder="e.g. Global, US, Europe"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signal-time">Time Window (years)</Label>
                    <Input
                      id="signal-time"
                      type="number"
                      value={signalTimeWindow}
                      onChange={(e) => setSignalTimeWindow(e.target.value)}
                      placeholder="5"
                    />
                  </div>
                </div>

                <Button
                  onClick={testSignalCurve}
                  disabled={signalLoading}
                  className="w-full"
                >
                  {signalLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Signal Curve Analysis
                    </>
                  )}
                </Button>

                {signalError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{signalError}</AlertDescription>
                  </Alert>
                )}

                {signalResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {signalResults.points.length} time points
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <SignalCurve
                        data={signalResults.points}
                        theme={signalResults.theme}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Value Map */}
          <TabsContent value="value" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Value Map Analysis</CardTitle>
                <CardDescription>
                  Analyse strategic options on ease, impact, and traction
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="value-options">Strategic Options (comma-separated)</Label>
                  <Input
                    id="value-options"
                    value={valueOptions}
                    onChange={(e) => setValueOptions(e.target.value)}
                    placeholder="e.g. AI Integration, Cloud Migration"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="value-context">Context (optional)</Label>
                  <Textarea
                    id="value-context"
                    value={valueContext}
                    onChange={(e) => setValueContext(e.target.value)}
                    placeholder="Additional context for the analysis..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={testValueMap}
                  disabled={valueLoading}
                  className="w-full"
                >
                  {valueLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Value Map Analysis
                    </>
                  )}
                </Button>

                {valueError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{valueError}</AlertDescription>
                  </Alert>
                )}

                {valueResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {valueResults.options.length} options
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <ValueMap data={valueResults.options} />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Capability Ladder */}
          <TabsContent value="capability" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Capability Ladder Analysis</CardTitle>
                <CardDescription>
                  Assess capability maturity levels (0-100)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="capability-list">Capabilities (comma-separated)</Label>
                  <Input
                    id="capability-list"
                    value={capabilityList}
                    onChange={(e) => setCapabilityList(e.target.value)}
                    placeholder="e.g. API Management, CI/CD"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="capability-context">Context (optional)</Label>
                  <Textarea
                    id="capability-context"
                    value={capabilityContext}
                    onChange={(e) => setCapabilityContext(e.target.value)}
                    placeholder="Additional context for the analysis..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={testCapabilityLadder}
                  disabled={capabilityLoading}
                  className="w-full"
                >
                  {capabilityLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Capability Analysis
                    </>
                  )}
                </Button>

                {capabilityError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{capabilityError}</AlertDescription>
                  </Alert>
                )}

                {capabilityResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {capabilityResults.capabilities.length} capabilities
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <CapabilityLadder
                        data={capabilityResults.capabilities}
                        title={capabilityResults.title}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Feature Priority Grid */}
          <TabsContent value="feature" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Feature Priority Analysis</CardTitle>
                <CardDescription>
                  Score features on importance and user delight
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="feature-list">Features (comma-separated)</Label>
                  <Input
                    id="feature-list"
                    value={featureList}
                    onChange={(e) => setFeatureList(e.target.value)}
                    placeholder="e.g. Real-time collaboration, Offline mode"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="feature-context">Context (optional)</Label>
                  <Textarea
                    id="feature-context"
                    value={featureContext}
                    onChange={(e) => setFeatureContext(e.target.value)}
                    placeholder="Additional context for the analysis..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={testFeaturePriority}
                  disabled={featureLoading}
                  className="w-full"
                >
                  {featureLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Feature Priority Analysis
                    </>
                  )}
                </Button>

                {featureError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{featureError}</AlertDescription>
                  </Alert>
                )}

                {featureResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {featureResults.features.length} features
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <FeaturePriorityGrid
                        data={featureResults.features}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Signal Horizon */}
          <TabsContent value="horizon" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Signal Horizon Analysis</CardTitle>
                <CardDescription>
                  Plot emerging signals on social momentum and AI curiosity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="horizon-signals">Emerging Signals (comma-separated)</Label>
                  <Input
                    id="horizon-signals"
                    value={horizonSignals}
                    onChange={(e) => setHorizonSignals(e.target.value)}
                    placeholder="e.g. Quantum Computing, Edge AI"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="horizon-context">Context (optional)</Label>
                  <Textarea
                    id="horizon-context"
                    value={horizonContext}
                    onChange={(e) => setHorizonContext(e.target.value)}
                    placeholder="Additional context for the analysis..."
                    rows={3}
                  />
                </div>

                <Button
                  onClick={testSignalHorizon}
                  disabled={horizonLoading}
                  className="w-full"
                >
                  {horizonLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Signal Horizon Analysis
                    </>
                  )}
                </Button>

                {horizonError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{horizonError}</AlertDescription>
                  </Alert>
                )}

                {horizonResults && (
                  <>
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        Successfully analysed {horizonResults.signals.length} signals
                      </AlertDescription>
                    </Alert>

                    <div className="mt-4">
                      <SignalHorizon
                        data={horizonResults.signals.map((s: any) => ({
                          name: s.signal,
                          socialMomentum: s.momentum,
                          llmCuriosity: s.curiosity,
                          confidence: 80, // Default confidence value
                        }))}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
