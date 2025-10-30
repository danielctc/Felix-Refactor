import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

const reports = [
  {
    name: "Azure vs AWS for regulated workloads",
    type: "Comparison",
    owner: "alice@lovable.cloud",
    updated: "Today",
    status: "Fresh",
  },
  {
    name: "Vendor profile: Snowflake UK",
    type: "Vendor",
    owner: "ben@lovable.cloud",
    updated: "Yesterday",
    status: "Cached",
  },
  {
    name: "FinOps maturity for RetailCo",
    type: "Practice",
    owner: "chloe@lovable.cloud",
    updated: "2 days ago",
    status: "Stale",
  },
];

const Reports = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Reports</h1>
            <p className="text-muted-foreground">
              Browse generated outputs, export PDFs, and manage TTL refreshes.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary">Refresh selected</Button>
            <Button>Create new report</Button>
          </div>
        </div>

        <Tabs defaultValue="library" className="space-y-6">
          <TabsList>
            <TabsTrigger value="library">Library</TabsTrigger>
            <TabsTrigger value="schedules">Schedules</TabsTrigger>
            <TabsTrigger value="exports">Exports</TabsTrigger>
          </TabsList>

          <TabsContent value="library" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Report library</CardTitle>
                <CardDescription>Up to 12 most recent builds within the 30-day cache window.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="space-y-2">
                    <Label htmlFor="search">Search</Label>
                    <Input id="search" placeholder="Filter by title or owner" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="type">Type</Label>
                    <Select defaultValue="all">
                      <SelectTrigger id="type">
                        <SelectValue placeholder="Select report type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="comparison">Comparison</SelectItem>
                        <SelectItem value="vendor">Vendor</SelectItem>
                        <SelectItem value="technology">Technology</SelectItem>
                        <SelectItem value="practice">Practice</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select defaultValue="all">
                      <SelectTrigger id="status">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="fresh">Fresh</SelectItem>
                        <SelectItem value="cached">Cached</SelectItem>
                        <SelectItem value="stale">Stale</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="owner">Owner</Label>
                    <Input id="owner" placeholder="alice@lovable.cloud" />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40px]">
                        <Checkbox aria-label="Select all reports" />
                      </TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.name}>
                        <TableCell>
                          <Checkbox aria-label={`Select ${report.name}`} />
                        </TableCell>
                        <TableCell className="font-medium">{report.name}</TableCell>
                        <TableCell>{report.type}</TableCell>
                        <TableCell>{report.owner}</TableCell>
                        <TableCell>{report.updated}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              report.status === "Fresh"
                                ? "secondary"
                                : report.status === "Stale"
                                ? "destructive"
                                : "outline"
                            }
                          >
                            {report.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="link" className="px-0 text-sm">Open</Button>
                          <Button variant="link" className="px-0 text-sm">Email</Button>
                          <Button variant="link" className="px-0 text-sm">Export</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="schedules" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Email schedules</CardTitle>
                <CardDescription>Configure summaries sent via Resend.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="font-medium">Fresh build</p>
                    <p className="text-sm text-muted-foreground">
                      Send a summary the first time a report is generated.
                    </p>
                    <SwitchRow label="Send automatically" defaultChecked />
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="font-medium">Weekly digest</p>
                    <p className="text-sm text-muted-foreground">
                      Collates report KPIs every Monday at 08:00 UK.
                    </p>
                    <SwitchRow label="Enable weekly digest" defaultChecked />
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="font-medium">Major changes</p>
                    <p className="text-sm text-muted-foreground">
                      Trigger when sentiment or KPIs shift materially.
                    </p>
                    <SwitchRow label="Send change alerts" />
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <p className="font-medium">Manual refresh</p>
                    <p className="text-sm text-muted-foreground">
                      Notify subscribers when a user forces a rebuild.
                    </p>
                    <SwitchRow label="Notify team" defaultChecked />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button>Save schedules</Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="exports" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>PDF exports</CardTitle>
                <CardDescription>Audit the PDF and JSON export history.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">Last PDF</p>
                    <p className="text-2xl font-bold">2 hours ago</p>
                    <p className="text-xs text-muted-foreground">By alice@lovable.cloud</p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">Last email summary</p>
                    <p className="text-2xl font-bold">Yesterday</p>
                    <p className="text-xs text-muted-foreground">To exec distribution</p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">Cache TTL</p>
                    <p className="text-2xl font-bold">30 days</p>
                    <p className="text-xs text-muted-foreground">Override allowed</p>
                  </div>
                </div>
                <Separator />
                <Button variant="outline">Download latest PDF</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

interface SwitchRowProps {
  label: string;
  defaultChecked?: boolean;
}

const SwitchRow = ({ label, defaultChecked }: SwitchRowProps) => {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="text-sm">{label}</span>
      <Switch defaultChecked={defaultChecked} />
    </div>
  );
};

export default Reports;
