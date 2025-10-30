import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const analyticsEvents = [
  { id: "evt_123", type: "report.build", detail: "Comparison build completed", time: "2 minutes ago" },
  { id: "evt_124", type: "report.cache.hit", detail: "Served cached report", time: "12 minutes ago" },
  { id: "evt_125", type: "partner.refresh", detail: "Partner freshness check", time: "34 minutes ago" },
  { id: "evt_126", type: "auth.signin", detail: "Magic link sign-in", time: "1 hour ago" },
  { id: "evt_127", type: "report.email", detail: "Weekly digest sent", time: "2 hours ago" },
];

const AdminSystem = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">System</h1>
          <p className="text-muted-foreground">Monitor queues, performance, and recent analytics events.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Queue depth</CardTitle>
              <CardDescription>Current background jobs waiting.</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold">12</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Build p95</CardTitle>
              <CardDescription>Fresh build 95th percentile.</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold">4.7s</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Error rate</CardTitle>
              <CardDescription>Rolling 24-hour failures.</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold">0.8%</CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Last 10 analytics events</CardTitle>
            <CardDescription>Trace actions across the platform.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Detail</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analyticsEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-mono text-xs">{event.id}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{event.type}</Badge>
                    </TableCell>
                    <TableCell>{event.detail}</TableCell>
                    <TableCell>{event.time}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cache performance</CardTitle>
            <CardDescription>Fresh vs cached requests over the last 24 hours.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground">Cache hit</p>
              <p>82% (target ≥75%)</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground">Fresh builds</p>
              <p>18% (target ≤25%)</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground">Manual refreshes</p>
              <p>6 (past day)</p>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminSystem;
