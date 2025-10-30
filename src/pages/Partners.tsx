import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const partners = [
  {
    name: "CloudShift",
    tier: "Featured",
    verified: true,
    updated: "12 days ago",
    domains: ["Cloud architecture", "FinOps"],
  },
  {
    name: "SecuriCore",
    tier: "Free",
    verified: true,
    updated: "34 days ago",
    domains: ["Security & compliance"],
  },
  {
    name: "KubeWorks",
    tier: "Featured",
    verified: false,
    updated: "178 days ago",
    domains: ["Kubernetes", "Data / AI"],
  },
];

const Partners = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Partners</h1>
            <p className="text-muted-foreground">
              Manage partner weighting, freshness, and sponsored placements.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary">Invite partner</Button>
            <Button>Create spotlight</Button>
          </div>
        </div>

        <Tabs defaultValue="directory" className="space-y-6">
          <TabsList>
            <TabsTrigger value="directory">Directory</TabsTrigger>
            <TabsTrigger value="weighting">Weighting</TabsTrigger>
            <TabsTrigger value="sponsored">Sponsored</TabsTrigger>
          </TabsList>

          <TabsContent value="directory" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Partner directory</CardTitle>
                <CardDescription>Verified UK partners refreshed every 90 days.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="partner-search">Search</Label>
                    <Input id="partner-search" placeholder="Filter partners" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="partner-tier">Tier</Label>
                    <Select defaultValue="all">
                      <SelectTrigger id="partner-tier">
                        <SelectValue placeholder="Select tier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="featured">Featured</SelectItem>
                        <SelectItem value="sponsored">Sponsored</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="partner-domain">Domain</Label>
                    <Input id="partner-domain" placeholder="Cloud architecture" />
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Partner</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Domains</TableHead>
                      <TableHead>Last update</TableHead>
                      <TableHead>Verified</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partners.map((partner) => (
                      <TableRow key={partner.name}>
                        <TableCell className="font-medium">{partner.name}</TableCell>
                        <TableCell>
                          <Badge variant={partner.tier === "Featured" ? "secondary" : "outline"}>{partner.tier}</Badge>
                        </TableCell>
                        <TableCell>{partner.domains.join(", ")}</TableCell>
                        <TableCell>{partner.updated}</TableCell>
                        <TableCell>
                          <Badge variant={partner.verified ? "default" : "destructive"}>
                            {partner.verified ? "Verified" : "Needs review"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="link" className="px-0 text-sm">View profile</Button>
                          <Button variant="link" className="px-0 text-sm">Book clinic</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="weighting">
            <Card>
              <CardHeader>
                <CardTitle>Ranking weights</CardTitle>
                <CardDescription>Adjust partner ranking inputs. Total must equal 100%.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <WeightRow label="Tag match" defaultValue={40} />
                <WeightRow label="Freshness" defaultValue={20} />
                <WeightRow label="Evidence" defaultValue={20} />
                <WeightRow label="Engagement" defaultValue={10} />
                <WeightRow label="Tier boost" defaultValue={10} />
                <p className="text-sm text-muted-foreground">Auto-hide partners older than 180 days and enforce max two sponsored placements.</p>
                <Button>Save weighting</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sponsored">
            <Card>
              <CardHeader>
                <CardTitle>Sponsored queue</CardTitle>
                <CardDescription>Manual approvals for sponsored partner slots.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {partners.map((partner) => (
                  <div key={partner.name} className="flex flex-col gap-3 rounded-lg border p-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium">{partner.name}</p>
                      <p className="text-sm text-muted-foreground">{partner.domains.join(", ")}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Label className="text-xs uppercase text-muted-foreground">Sponsored</Label>
                      <Checkbox defaultChecked={partner.tier === "Featured"} />
                      <Button variant="outline" size="sm">Approve</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

interface WeightRowProps {
  label: string;
  defaultValue: number;
}

const WeightRow = ({ label, defaultValue }: WeightRowProps) => {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">
        <Input type="number" min={0} max={100} defaultValue={defaultValue} className="w-20" />
        <span className="text-sm text-muted-foreground">%</span>
      </div>
    </div>
  );
};

export default Partners;
