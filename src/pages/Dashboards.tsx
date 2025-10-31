import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

const Dashboards = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboards</h1>
            <p className="text-muted-foreground">
              Monitor curated Canvas views and saved reports tailored to your workspace.
            </p>
          </div>
          <Button variant="secondary" className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            New dashboard
          </Button>
        </div>

        <Card>
          <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Find a dashboard</CardTitle>
              <CardDescription>
                Search by name, report slug, or owner to jump straight into an insight workspace.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row">
            <Input placeholder="Start typing to filter dashboards" className="sm:flex-1" />
            <Button className="w-full sm:w-auto">Browse library</Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          {["Executive overview", "Adoption by segment", "Partner funnel", "Report QA"].map(
            (title) => (
              <Card key={title} className="border-dashed">
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>
                    Pin priority dashboards here so the team always has the latest numbers on hand.
                  </CardDescription>
                </CardHeader>
              </Card>
            ),
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboards;
