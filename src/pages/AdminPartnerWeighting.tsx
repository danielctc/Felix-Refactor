import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";

const weightingDefaults = [
  { label: "Tag match", value: 40 },
  { label: "Freshness", value: 20 },
  { label: "Evidence", value: 20 },
  { label: "Engagement", value: 10 },
  { label: "Tier boost", value: 10 },
];

const partnerQueue = [
  { name: "CloudShift", tier: "Featured", updated: "10 days ago", sponsored: true },
  { name: "SecuriCore", tier: "Free", updated: "34 days ago", sponsored: false },
  { name: "KubeWorks", tier: "Sponsored", updated: "178 days ago", sponsored: true },
];

const AdminPartnerWeighting = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Partner weighting</h1>
          <p className="text-muted-foreground">Control ranking logic, sponsorship limits, and freshness policies.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Weight configuration</CardTitle>
            <CardDescription>Total must equal 100%. Auto-hide partners older than 180 days.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {weightingDefaults.map((weight) => (
              <div key={weight.label} className="space-y-2">
                <Label htmlFor={weight.label}>{weight.label}</Label>
                <Input id={weight.label} type="number" defaultValue={weight.value} className="w-full" />
              </div>
            ))}
            <div className="space-y-2">
              <Label htmlFor="max-sponsored">Max sponsored slots</Label>
              <Input id="max-sponsored" type="number" min={0} max={2} defaultValue={2} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="freshness-window">Freshness window (days)</Label>
              <Input id="freshness-window" type="number" min={30} max={180} defaultValue={90} />
            </div>
          </CardContent>
          <div className="flex justify-end gap-2 border-t px-6 py-4">
            <Button variant="outline">Reset</Button>
            <Button>Save weighting</Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Partner table</CardTitle>
            <CardDescription>Review tier, verification status, and sponsorship flags.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Partner</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Last update</TableHead>
                  <TableHead>Sponsored</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partnerQueue.map((partner) => (
                  <TableRow key={partner.name}>
                    <TableCell className="font-medium">{partner.name}</TableCell>
                    <TableCell>{partner.tier}</TableCell>
                    <TableCell>{partner.updated}</TableCell>
                    <TableCell>
                      <Checkbox checked={partner.sponsored} readOnly />
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="link" className="px-0 text-sm">Approve</Button>
                      <Button variant="link" className="px-0 text-sm">Veto</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminPartnerWeighting;
