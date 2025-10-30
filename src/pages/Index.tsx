import { DashboardLayout } from "@/components/DashboardLayout";
import { C1Component } from "@/components/C1Component";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const savedReports = [
  {
    title: "Azure vs AWS for regulated workloads",
    type: "Comparison",
    updated: "2 hours ago",
  },
  {
    title: "Vendor profile: Snowflake UK",
    type: "Vendor",
    updated: "Yesterday",
  },
  {
    title: "Practice: FinOps maturity",
    type: "Practice",
    updated: "3 days ago",
  },
];

const sentimentQuotes = [
  {
    quote: "The comparison report surfaced actionable differences in under five minutes.",
    source: "Reddit /r/uktech",
    sentiment: "positive",
  },
  {
    quote: "Partner suggestions helped us shortlist vendors with current references.",
    source: "Customer interview",
    sentiment: "positive",
  },
  {
    quote: "We still need deeper cost breakdowns for burst workloads.",
    source: "NPS feedback",
    sentiment: "negative",
  },
];

const suggestions = [
  {
    title: "Compare Azure Stack HCI vs VMware",
    description: "Hybrid cloud readiness for on-prem consolidation.",
  },
  {
    title: "Review UK sovereign cloud partners",
    description: "Pre-filtered for data residency and 90-day freshness.",
  },
  {
    title: "Benchmark AI inference costs",
    description: "Cross-provider GPU pricing with override support.",
  },
];

const partnerCards = [
  {
    name: "CloudShift",
    tier: "Featured",
    summary: "Azure landing zones and FCA blueprint updated 10 days ago.",
  },
  {
    name: "SecuriCore",
    tier: "Verified",
    summary: "Managed SOC with zero-trust accelerators.",
  },
  {
    name: "KubeWorks",
    tier: "Sponsored",
    summary: "Platform engineering specialists for GKE and EKS.",
  },
];

const mockBuilderPreview = {
  title: "Comparison preview",
  summary:
    "You are building a comparison between Azure and AWS for regulated UK workloads. The report will emphasise compliance guardrails, cost predictability, and partner readiness.",
  sentiment: {
    score: 0.58,
    quotes: sentimentQuotes,
  },
};

const Index = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <Card className="overflow-hidden border-0 bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 text-white">
          <CardContent className="flex flex-col gap-6 p-8 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <p className="text-sm uppercase tracking-wide text-indigo-200">Lovable Cloud</p>
              <h1 className="text-3xl font-bold">Create a decision-ready report in minutes</h1>
              <p className="max-w-xl text-indigo-100">
                Use the builder to launch Comparison, Vendor, Technology, or Practice reports. Email verification handled via Resend.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary">New Comparison report</Button>
                <Button variant="outline" className="border-indigo-300 text-indigo-100">
                  New Vendor report
                </Button>
                <Button variant="outline" className="border-indigo-300 text-indigo-100">
                  New Technology report
                </Button>
                <Button variant="outline" className="border-indigo-300 text-indigo-100">
                  New Practice report
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-900/40 p-6 text-sm">
              <p className="font-semibold">Need sign-in?</p>
              <p className="text-indigo-200">Use the magic link from {{LOGIN_URL}} to secure access.</p>
              <Separator className="my-4 border-indigo-500/40" />
              <p className="text-indigo-200 text-xs">Guidance only — not a contract.</p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Report builder</CardTitle>
              <CardDescription>Default Comparison flow with UK scope locked.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Tabs defaultValue="comparison" className="space-y-6">
                <TabsList>
                  <TabsTrigger value="comparison">Comparison</TabsTrigger>
                  <TabsTrigger value="vendor">Vendor</TabsTrigger>
                  <TabsTrigger value="technology">Technology</TabsTrigger>
                  <TabsTrigger value="practice">Practice</TabsTrigger>
                </TabsList>

                <TabsContent value="comparison" className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="entity-a">Entity A</Label>
                      <Input id="entity-a" placeholder="Azure" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="entity-b">Entity B</Label>
                      <Input id="entity-b" placeholder="AWS" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timeframe">Timeframe</Label>
                      <Select defaultValue="90">
                        <SelectTrigger id="timeframe">
                          <SelectValue placeholder="Select timeframe" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="30">30 days</SelectItem>
                          <SelectItem value="60">60 days</SelectItem>
                          <SelectItem value="90">90 days</SelectItem>
                          <SelectItem value="180">180 days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="override">Google Sheet override</Label>
                      <Input id="override" placeholder="https://docs.google.com/..." />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Weights</Label>
                      <div className="space-y-2 rounded-lg border p-4 text-sm">
                        <WeightRow label="Strategy" value={25} />
                        <WeightRow label="Execution" value={20} />
                        <WeightRow label="Innovation" value={20} />
                        <WeightRow label="Security" value={20} />
                        <WeightRow label="Cost" value={15} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prompt-override">Prompt override</Label>
                      <Textarea id="prompt-override" placeholder="Optional system prompt override" rows={6} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button>Build report</Button>
                    <Button variant="outline">Clear</Button>
                  </div>
                </TabsContent>

                <TabsContent value="vendor" className="text-sm text-muted-foreground">
                  Vendor reports focus on single supplier performance, sentiment, and partner alignment.
                </TabsContent>
                <TabsContent value="technology" className="text-sm text-muted-foreground">
                  Technology reports emphasise platform capabilities, cost structures, and roadmap risk.
                </TabsContent>
                <TabsContent value="practice" className="text-sm text-muted-foreground">
                  Practice reports assess organisational maturity across the five-domain radar.
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Build status</CardTitle>
              <CardDescription>Live preview of the selected draft.</CardDescription>
            </CardHeader>
            <CardContent>
              <C1Component data={mockBuilderPreview} />
            </CardContent>
            <CardFooter className="flex flex-wrap gap-2">
              <Button variant="outline">Save draft</Button>
              <Button variant="outline">Email summary</Button>
              <Button>Export PDF</Button>
            </CardFooter>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Saved reports</CardTitle>
              <CardDescription>Recent builds still within the 30-day cache window.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {savedReports.map((report) => (
                <div key={report.title} className="flex flex-col gap-1 rounded-lg border p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-medium">{report.title}</p>
                    <p className="text-sm text-muted-foreground">{report.type} • {report.updated}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm">Open</Button>
                    <Button variant="outline" size="sm">Email</Button>
                    <Button size="sm">Export</Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills radar</CardTitle>
              <CardDescription>Top gaps based on evidence weighting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2 text-center text-sm">
                <div className="space-y-1">
                  <Badge variant="secondary">3</Badge>
                  <p>Cloud architecture</p>
                </div>
                <div className="space-y-1">
                  <Badge variant="secondary">2</Badge>
                  <p>Kubernetes & platform</p>
                </div>
                <div className="space-y-1">
                  <Badge variant="secondary">3</Badge>
                  <p>Security & compliance</p>
                </div>
                <div className="space-y-1">
                  <Badge variant="secondary">2</Badge>
                  <p>Data / AI</p>
                </div>
                <div className="space-y-1">
                  <Badge variant="secondary">1</Badge>
                  <p>FinOps</p>
                </div>
              </div>
              <Separator />
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-medium">Gap: FinOps</p>
                  <p className="text-muted-foreground">Action: Schedule FinOps clinic with partner network.</p>
                </div>
                <div>
                  <p className="font-medium">Gap: Data / AI governance</p>
                  <p className="text-muted-foreground">Action: Align with SecuriCore for model risk controls.</p>
                </div>
                <div>
                  <p className="font-medium">Gap: Kubernetes SRE</p>
                  <p className="text-muted-foreground">Action: Review KubeWorks lab artefacts.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sentiment (90 days)</CardTitle>
              <CardDescription>Positive and negative quotes with source attribution.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {sentimentQuotes.map((quote) => (
                <div key={quote.quote} className="space-y-2 rounded-lg border p-4">
                  <p className="text-sm leading-relaxed">“{quote.quote}”</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className={quote.sentiment === "negative" ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}>
                      {quote.sentiment}
                    </span>
                    <span>{quote.source}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Suggested comparisons & products</CardTitle>
              <CardDescription>Pre-filled shortcuts based on tenant activity.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {suggestions.map((suggestion) => (
                <div key={suggestion.title} className="flex items-start justify-between gap-4 rounded-lg border p-4">
                  <div>
                    <p className="font-medium">{suggestion.title}</p>
                    <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                  </div>
                  <Button variant="outline" size="sm">
                    Launch
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Related partners</CardTitle>
            <CardDescription>Up to five partners surfaced for this tenant.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {partnerCards.map((partner) => (
              <div key={partner.name} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{partner.name}</p>
                  <Badge variant={partner.tier === "Sponsored" ? "destructive" : "secondary"}>{partner.tier}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{partner.summary}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">View profile</Button>
                  <Button size="sm">Book clinic</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

interface WeightRowProps {
  label: string;
  value: number;
}

const WeightRow = ({ label, value }: WeightRowProps) => (
  <div className="flex items-center justify-between">
    <span>{label}</span>
    <span className="font-medium">{value}%</span>
  </div>
);

export default Index;
