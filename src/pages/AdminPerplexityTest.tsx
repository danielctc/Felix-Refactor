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
      const errorMessage = error.message || "Failed to analyze vendors";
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
      const errorMessage = error.message || "Failed to analyze signal curve";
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
        throw new Error("Please enter at least one option");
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
      const errorMessage = error.message || "Failed to analyze options";
      setValueError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setValueLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Perplexity AI Testing"
        description="Test and validate Perplexity-powered analysis edge functions with live data"
      >
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            This interface calls the Perplexity AI edge functions to generate real-time analysis.
            Each request uses your Perplexity API quota. Results are cached for demonstration.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="techfit" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="techfit">TechFit Map</TabsTrigger>
            <TabsTrigger value="signal">Signal Curve</TabsTrigger>
            <TabsTrigger value="value">Value Map</TabsTrigger>
          </TabsList>

          {/* TechFit Map Tab */}
          <TabsContent value="techfit" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>TechFit Map - Vendor Analysis</CardTitle>
                <CardDescription>
                  Analyze vendors on customer proof and execution strength using Perplexity AI
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="vendors">Vendors (comma-separated)</Label>
                  <Input
                    id="vendors"
                    placeholder="e.g., Microsoft Azure, AWS, Google Cloud"
                    value={techFitVendors}
                    onChange={(e) => setTechFitVendors(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="techfit-context">Context (optional)</Label>
                  <Textarea
                    id="techfit-context"
                    placeholder="Add any additional context about your requirements..."
                    value={techFitContext}
                    onChange={(e) => setTechFitContext(e.target.value)}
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
                      Analyzing vendors...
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
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      Analysis complete! Analyzed {techFitResults.vendors?.length || 0} vendors.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {techFitResults && (
              <div className="space-y-4">
                <TechFitMap
                  data={techFitResults.vendors.map((v: any) => ({
                    vendor: v.name,
                    x: v.customer_proof,
                    y: v.execution_strength,
                  }))}
                  xLabel={techFitResults.axis?.x_label || "Customer proof"}
                  yLabel={techFitResults.axis?.y_label || "Execution strength"}
                />

                <Card>
                  <CardHeader>
                    <CardTitle>Analysis Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {techFitResults.vendors.map((vendor: any, idx: number) => (
                        <div key={idx} className="border-b pb-4 last:border-0">
                          <h4 className="font-semibold text-lg mb-2">{vendor.name}</h4>
                          <div className="grid grid-cols-2 gap-4 mb-2">
                            <div>
                              <span className="text-sm text-muted-foreground">Customer Proof:</span>
                              <span className="ml-2 font-medium">{vendor.customer_proof}/100</span>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Execution Strength:</span>
                              <span className="ml-2 font-medium">{vendor.execution_strength}/100</span>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{vendor.notes}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* Signal Curve Tab */}
          <TabsContent value="signal" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Signal Curve - Expectation Timeline</CardTitle>
                <CardDescription>
                  Track how expectations change for a technology theme over time
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="theme">Technology Theme</Label>
                  <Input
                    id="theme"
                    placeholder="e.g., Generative AI, Quantum Computing"
                    value={signalTheme}
                    onChange={(e) => setSignalTheme(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="region">Region/Market</Label>
                    <Input
                      id="region"
                      placeholder="e.g., Global, North America"
                      value={signalRegion}
                      onChange={(e) => setSignalRegion(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timewindow">Time Window (years)</Label>
                    <Input
                      id="timewindow"
                      type="number"
                      placeholder="5"
                      value={signalTimeWindow}
                      onChange={(e) => setSignalTimeWindow(e.target.value)}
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
                      Analyzing signal curve...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Signal Analysis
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
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      Analysis complete! Generated {signalResults.points?.length || 0} data points.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {signalResults && (
              <SignalCurve
                data={signalResults.points}
                theme={signalResults.theme}
              />
            )}
          </TabsContent>

          {/* Value Map Tab */}
          <TabsContent value="value" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Value Map - Strategic Analysis</CardTitle>
                <CardDescription>
                  Analyze strategic options on ease of implementation vs business impact
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="options">Options (comma-separated)</Label>
                  <Input
                    id="options"
                    placeholder="e.g., AI Integration, Cloud Migration, DevOps Automation"
                    value={valueOptions}
                    onChange={(e) => setValueOptions(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="value-context">Context (optional)</Label>
                  <Textarea
                    id="value-context"
                    placeholder="Add any additional context about your organization or requirements..."
                    value={valueContext}
                    onChange={(e) => setValueContext(e.target.value)}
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
                      Analyzing options...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Value Analysis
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
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      Analysis complete! Analyzed {valueResults.options?.length || 0} options.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {valueResults && (
              <div className="space-y-4">
                <ValueMap
                  data={valueResults.options}
                />

                <Card>
                  <CardHeader>
                    <CardTitle>Analysis Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {valueResults.options.map((option: any, idx: number) => (
                        <div key={idx} className="border-b pb-4 last:border-0">
                          <h4 className="font-semibold text-lg mb-2">{option.name}</h4>
                          <div className="grid grid-cols-3 gap-4 mb-2">
                            <div>
                              <span className="text-sm text-muted-foreground">Ease:</span>
                              <span className="ml-2 font-medium">{option.ease}/100</span>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Impact:</span>
                              <span className="ml-2 font-medium">{option.impact}/100</span>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Traction:</span>
                              <span className="ml-2 font-medium">{option.traction}</span>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{option.notes}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
