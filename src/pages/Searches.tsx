import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const savedSearches = [
  {
    name: "Cloud security vendors",
    type: "Comparison",
    updated: "2 hours ago",
    filters: "UK, SOC 2, <£50k",
  },
  {
    name: "AI platform short list",
    type: "Technology",
    updated: "Yesterday",
    filters: "Inference cost <£0.03",
  },
  {
    name: "Managed Kubernetes partners",
    type: "Partner",
    updated: "3 days ago",
    filters: "Kubernetes, 90-day update",
  },
];

const Searches = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Searches</h1>
            <p className="text-muted-foreground">Curate and revisit discovery queries with consistent filters.</p>
          </div>
          <Button>Create new search</Button>
        </div>

        <Tabs defaultValue="history" className="space-y-6">
          <TabsList>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="overrides">Overrides</TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent searches</CardTitle>
                <CardDescription>
                  Every run is cached for 30 days with quick access to build status and alerts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Filters</TableHead>
                      <TableHead>Last run</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {savedSearches.map((search) => (
                      <TableRow key={search.name}>
                        <TableCell className="font-medium">{search.name}</TableCell>
                        <TableCell>{search.type}</TableCell>
                        <TableCell>{search.filters}</TableCell>
                        <TableCell>{search.updated}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <CardTitle>Email alerts</CardTitle>
                <CardDescription>Control notification cadence per saved search.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {savedSearches.map((search) => (
                  <div key={search.name} className="flex flex-col gap-3 rounded-lg border p-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium">{search.name}</p>
                      <p className="text-sm text-muted-foreground">{search.filters}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Label className="text-xs uppercase text-muted-foreground">Weekly summary</Label>
                      <Switch defaultChecked />
                      <Label className="text-xs uppercase text-muted-foreground">Major changes</Label>
                      <Switch />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="overrides">
            <Card>
              <CardHeader>
                <CardTitle>Data overrides</CardTitle>
                <CardDescription>Reference Google Sheet inputs or manual cost corrections.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="override-url">Google Sheet URL</Label>
                    <Input id="override-url" placeholder="https://docs.google.com/..." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="override-notes">Notes</Label>
                    <Input id="override-notes" placeholder="Describe the override for audit" />
                  </div>
                </div>
                <Button>Save override</Button>
                <Badge variant="outline">Last uploaded 4 days ago</Badge>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Searches;
