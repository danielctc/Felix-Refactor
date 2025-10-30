import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const kpis = [
  { label: "Active prompts", value: "12", detail: "3 tenant overrides" },
  { label: "Published partners", value: "46", detail: "4 pending refresh" },
  { label: "Reports (7-day)", value: "118", detail: "+22% vs prior" },
  { label: "Build p95", value: "4.7s", detail: "Target ≤5s" },
  { label: "Cache hit", value: "82%", detail: "+6pts" },
];

const AdminOverview = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Admin overview</h1>
          <p className="text-muted-foreground">Monitor platform health across prompts, partners, and reports.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {kpis.map((kpi) => (
            <Card key={kpi.label}>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
                <CardDescription className="text-2xl font-bold text-foreground">{kpi.value}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{kpi.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent admin activity</CardTitle>
              <CardDescription>Key actions completed in the last 24 hours.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 rounded-lg border p-4">
                <p className="font-medium">Prompt rollback</p>
                <p className="text-sm text-muted-foreground">v1.3 reverted to v1.2 for Practice reports.</p>
                <Badge variant="outline">2 hours ago</Badge>
              </div>
              <div className="space-y-2 rounded-lg border p-4">
                <p className="font-medium">Partner veto</p>
                <p className="text-sm text-muted-foreground">Removed sponsored slot exceeding policy.</p>
                <Badge variant="outline">4 hours ago</Badge>
              </div>
              <div className="space-y-2 rounded-lg border p-4">
                <p className="font-medium">System notice</p>
                <p className="text-sm text-muted-foreground">Build queue cleared. p95 restored to target.</p>
                <Badge variant="outline">8 hours ago</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Queues & telemetry</CardTitle>
              <CardDescription>Watch service pressure and error budgets.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">Prompt approval queue</p>
                <p>1 waiting review • SLA 4 hours</p>
              </div>
              <Separator />
              <div>
                <p className="font-medium text-foreground">Partner refresh queue</p>
                <p>4 pending verification • 2 ageing >120 days</p>
              </div>
              <Separator />
              <div>
                <p className="font-medium text-foreground">System alerts</p>
                <p>No critical alerts • Last incident resolved 3 days ago</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminOverview;
