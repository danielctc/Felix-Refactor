import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Sparkles, FileSpreadsheet, Search, Loader2, AlertCircle, Trash2, RefreshCw } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  completed: "default",
  queued: "secondary",
  running: "secondary",
  failed: "destructive",
};

export default function PremiumProspects() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<string | null>(null);

  // Fetch prospect lists from the database
  const { data: lists, isLoading, error, refetch } = useQuery({
    queryKey: ["prospect-lists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prospect_lists")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds to see updates
  });

  // Manual status check mutation
  const checkStatusMutation = useMutation({
    mutationFn: async (listId: string) => {
      const { data, error } = await supabase.functions.invoke('parallel-check-status', {
        body: { list_id: listId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prospect-lists"] });
      toast.success("Status updated");
    },
    onError: (error: any) => {
      toast.error("Failed to check status: " + (error.message || "Unknown error"));
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (listId: string) => {
      const { error } = await supabase
        .from("prospect_lists")
        .delete()
        .eq("id", listId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prospect-lists"] });
      toast.success("Dataset deleted successfully");
      setDeleteDialogOpen(false);
      setListToDelete(null);
    },
    onError: () => {
      toast.error("Failed to delete dataset");
    },
  });

  const handleDeleteClick = (listId: string) => {
    setListToDelete(listId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (listToDelete) {
      deleteMutation.mutate(listToDelete);
    }
  };

  // Auto-poll running datasets
  useEffect(() => {
    if (!lists) return;

    const runningLists = lists.filter(
      (list) => list.status === 'running' || list.status === 'queued'
    );

    if (runningLists.length === 0) return;

    const interval = setInterval(() => {
      runningLists.forEach((list) => {
        checkStatusMutation.mutate(list.id);
      });
    }, 20000); // Check every 20 seconds

    return () => clearInterval(interval);
  }, [lists]);

  return (
    <DashboardLayout>
      <DashboardPage
        title="Build Your Own Dataset"
        description="Create custom datasets enriched with company profiles, validation checks, and fields you define."
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Build Dataset" },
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
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-muted-foreground">Loading datasets...</span>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-12 text-destructive">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  Failed to load datasets
                </div>
              ) : !lists || lists.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <FileSpreadsheet className="h-12 w-12 mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-1">No datasets yet</p>
                  <p className="text-sm">Create your first dataset to get started</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Name</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Source</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Results</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Created</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Actions</th>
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
                          <td className="px-4 py-2 capitalize">{list.source_type}</td>
                          <td className="px-4 py-2">{list.result_count}</td>
                          <td className="px-4 py-2">
                            {new Date(list.created_at).toLocaleDateString("en-GB")}
                          </td>
                          <td className="px-4 py-2">
                            <div className="flex gap-1">
                              {list.status === 'running' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    checkStatusMutation.mutate(list.id);
                                  }}
                                  disabled={checkStatusMutation.isPending}
                                  className="text-primary hover:text-primary hover:bg-primary/10"
                                  title="Check status"
                                >
                                  <RefreshCw className={`h-4 w-4 ${checkStatusMutation.isPending ? 'animate-spin' : ''}`} />
                                </Button>
                              )}
                              {list.status === 'completed' && list.result_count === 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    checkStatusMutation.mutate(list.id);
                                  }}
                                  disabled={checkStatusMutation.isPending}
                                  className="text-primary hover:text-primary hover:bg-primary/10"
                                  title="Refresh results"
                                >
                                  <RefreshCw className={`h-4 w-4 ${checkStatusMutation.isPending ? 'animate-spin' : ''}`} />
                                </Button>
                              )}
                              {list.status === 'failed' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/premium/prospects/query?retry=${list.id}`);
                                  }}
                                  className="text-primary hover:text-primary hover:bg-primary/10"
                                  title="Retry query"
                                >
                                  <RefreshCw className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClick(list.id);
                                }}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Build Your Dataset</DialogTitle>
              <DialogDescription>
                Choose how you'd like to build your custom dataset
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

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Dataset</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this dataset? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardPage>
    </DashboardLayout>
  );
}
