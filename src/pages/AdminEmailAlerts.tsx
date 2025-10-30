import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const schedules = [
  { name: "First build", description: "Send on initial completion", enabled: true },
  { name: "Manual refresh", description: "Send when an admin triggers refresh", enabled: true },
  { name: "Weekly summary", description: "Mondays 08:00 UK", enabled: true },
  { name: "Major changes", description: "Significant KPI or sentiment shift", enabled: false },
];

const AdminEmailAlerts = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Email & alerts</h1>
          <p className="text-muted-foreground">Configure Resend schedules, templates, and test deliveries.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Schedules</CardTitle>
            <CardDescription>Toggle delivery cadences per report event.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {schedules.map((schedule) => (
              <div key={schedule.name} className="flex flex-col gap-2 rounded-lg border p-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-medium">{schedule.name}</p>
                  <p className="text-sm text-muted-foreground">{schedule.description}</p>
                </div>
                <Switch defaultChecked={schedule.enabled} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Email template</CardTitle>
            <CardDescription>Subject and body defaults for Resend messages.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" defaultValue="[Report] {Title} — {Date}" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reply-to">Reply-to</Label>
                <Input id="reply-to" placeholder="reports@lovable.cloud" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email-body">Body</Label>
              <Textarea
                id="email-body"
                rows={8}
                defaultValue={`Title: {Title}\nDate: {Date}\nKPIs: {KPI_1}, {KPI_2}, {KPI_3}\nInsights: {INSIGHT_1}, {INSIGHT_2}, {INSIGHT_3}\nActions: {ACTION_1}, {ACTION_2}, {ACTION_3}`}
              />
            </div>
            <Button>Save template</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test delivery</CardTitle>
            <CardDescription>Send a proof to confirm formatting and deliverability.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="test-email">Email address</Label>
              <Input id="test-email" placeholder="you@company.com" />
            </div>
            <Button variant="outline">Send test email</Button>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminEmailAlerts;
