import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

const dashboards = [
  {
    name: "Build performance",
    description: "Monitor build latency, cache hit rates, and queue depth.",
    metrics: [
      { label: "Build p95", value: "4.7s", trend: "-0.3s vs last week" },
      { label: "Cache hit", value: "82%", trend: "+6pts" },
      { label: "Queue depth", value: "12", trend: "stable" },
    ],
  },
  {
    name: "Engagement",
    description: "Track report views, email engagement, and partner clicks.",
    metrics: [
      { label: "Report views", value: "1.4k", trend: "+18%" },
      { label: "Email CTR", value: "32%", trend: "+4pts" },
      { label: "Partner clicks", value: "265", trend: "+22%" },
    ],
  },
  {
    name: "Governance",
    description: "Ensure data freshness and SLA adherence.",
    metrics: [
      { label: "Fresh builds", value: "94%", trend: "p95 4.7s" },
      { label: "Stale reports", value: "3", trend: "refresh recommended" },
      { label: "Breaches", value: "0", trend: "within SLA" },
    ],
  },
];

const Dashboards = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboards</h1>
            <p className="text-muted-foreground">
              Ready-made performance views for teams who need a quick readout.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary">Schedule email summary</Button>
            <Button>Export PDF pack</Button>
          </div>
        </div>

        <Tabs defaultValue="operations" className="space-y-6">
          <TabsList>
            <TabsTrigger value="operations">Operations</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
            <TabsTrigger value="governance">Governance</TabsTrigger>
          </TabsList>

          <TabsContent value="operations" className="space-y-4">
            {dashboards.map((dashboard) => (
              <Card key={dashboard.name}>
                <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <CardTitle>{dashboard.name}</CardTitle>
                    <CardDescription>{dashboard.description}</CardDescription>
                  </div>
                  <Badge variant="outline">Updated 5 minutes ago</Badge>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    {dashboard.metrics.map((metric) => (
                      <div key={metric.label} className="rounded-lg border p-4">
                        <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
                        <p className="text-2xl font-bold">{metric.value}</p>
                        <p className="text-xs text-muted-foreground">{metric.trend}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="engagement">
            <Card>
              <CardHeader>
                <CardTitle>Stakeholder engagement</CardTitle>
                <CardDescription>
                  Email performance, partner clicks, and sign-in activity summarised for comms teams.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium text-muted-foreground">Email open rate</p>
                    <p className="text-2xl font-bold">54%</p>
                    <p className="text-xs text-muted-foreground">+9pts vs prior period</p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium text-muted-foreground">Report shares</p>
                    <p className="text-2xl font-bold">312</p>
                    <p className="text-xs text-muted-foreground">+15% week-on-week</p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium text-muted-foreground">Partner referrals</p>
                    <p className="text-2xl font-bold">87</p>
                    <p className="text-xs text-muted-foreground">Target 100</p>
                  </div>
                </div>
                <Separator />
                <p className="text-sm text-muted-foreground">
                  Use this dashboard to brief leadership on platform traction and report consumption.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="governance">
            <Card>
              <CardHeader>
                <CardTitle>Governance and hygiene</CardTitle>
                <CardDescription>
                  SLA, RLS, and compliance health-check for administrators.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">SLA adherence</p>
                    <p className="text-2xl font-bold">99.3%</p>
                    <p className="text-xs text-muted-foreground">Across cached and fresh builds</p>
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">RLS policy checks</p>
                    <p className="text-2xl font-bold">0 issues</p>
                    <p className="text-xs text-muted-foreground">Last audit: 36 hours ago</p>
                  </div>
                </div>
                <Separator />
                <Button variant="outline">Schedule compliance export</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Dashboards;
