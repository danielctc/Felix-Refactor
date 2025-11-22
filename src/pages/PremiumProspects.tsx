import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Sparkles, FileSpreadsheet, Search } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const lists = [
  {
    id: "list-1",
    name: "UK climate tech Series A",
    status: "complete",
    source: "findall",
    resultCount: 50,
    createdAt: "2025-11-20",
  },
  {
    id: "list-2",
    name: "Conference leads May",
    status: "complete",
    source: "upload",
    resultCount: 12,
    createdAt: "2025-11-18",
  },
];

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  complete: "default",
  queued: "secondary",
  running: "secondary",
  failed: "outline",
};

export default function PremiumProspects() {
  const canUseProduct = true;
  const navigate = useNavigate();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <DashboardLayout>
      <DashboardPage
        title="Prospect datasets"
        description="FindAll datasets enriched with company profiles, validation checks, and custom fields."
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Prospects" },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/premium/prospects/enrichment-library">
                <Sparkles className="h-4 w-4 mr-2" />
                Enrichment Library
              </Link>
            </Button>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Dataset
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* What You Can Do */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-3">
                <FileSpreadsheet className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Structured Output</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Get back clean, structured tables with exact fields you define - ready for CRM import or analysis
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <Sparkles className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Smart Validation</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Each result includes verification columns checking your specific criteria with citations
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <Plus className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Custom Enrichment</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Add any fields you need: revenue, employee count, tech stack, funding, contacts, and more
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Example Queries */}
          <Alert>
            <AlertDescription>
              <p className="font-medium mb-2">Example queries you can run:</p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• "Find UK companies founded after 2020 whose founders are former Google researchers" 
                  <span className="text-xs ml-1 text-primary">(with validation columns)</span>
                </li>
                <li>• "Healthcare startups with Series A funding and 20-50 employees"
                  <span className="text-xs ml-1 text-primary">(enriched with financials)</span>
                </li>
                <li>• "B2B SaaS companies in fintech with revenue $5M-$20M"
                  <span className="text-xs ml-1 text-primary">(custom revenue field)</span>
                </li>
              </ul>
            </AlertDescription>
          </Alert>
          {/* Datasets Table */}
          <Card>
            <CardHeader>
              <CardTitle>Your Datasets</CardTitle>
              <CardDescription>
                Manage and export your enriched prospect lists
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-muted-foreground">Name</th>
                      <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                      <th className="px-4 py-2 text-left font-medium text-muted-foreground">Source</th>
                      <th className="px-4 py-2 text-left font-medium text-muted-foreground">Results</th>
                      <th className="px-4 py-2 text-left font-medium text-muted-foreground">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {lists.map((list) => (
                      <tr key={list.id} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-2 font-medium">
                          <Link to={`/premium/prospects/${list.id}`} className="text-primary hover:underline">
                            {list.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2">
                          <Badge variant={statusVariant[list.status] ?? "outline"}>{list.status}</Badge>
                        </td>
                        <td className="px-4 py-2 capitalize">{list.source}</td>
                        <td className="px-4 py-2">{list.resultCount}</td>
                        <td className="px-4 py-2">
                          {new Date(list.createdAt).toLocaleDateString("en-GB")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Dataset</DialogTitle>
              <DialogDescription>
                Choose how you'd like to create your dataset
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  navigate("/premium/prospects/query");
                }}
              >
                <Search className="h-4 w-4 mr-2" />
                Create from Query
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  navigate("/premium/prospects/enrichment-library");
                }}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Use Enrichment Template
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  navigate("/premium/lead-enrichment");
                }}
              >
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Upload CSV for Enrichment
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </DashboardPage>
    </DashboardLayout>
  );
}
