import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Loader2, Bell, BellOff, RefreshCw, Edit, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MONITOR_CATEGORIES = [
  { value: "markets-finance", label: "Markets & Finance" },
  { value: "companies-products", label: "Companies & Products" },
  { value: "healthcare", label: "Healthcare" },
  { value: "science-technology", label: "Science & Technology" },
  { value: "compliance-regulatory", label: "Compliance & Regulatory" },
];

export default function PremiumMonitors() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedMonitor, setSelectedMonitor] = useState<any>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: monitors, isLoading } = useQuery({
    queryKey: ["topic-monitors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topic_monitors")
        .select("*, monitor_updates(count)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const createMonitorMutation = useMutation({
    mutationFn: async (payload: { name: string; category: string; description?: string }) => {
      const { data, error } = await supabase.functions.invoke("parallel-monitor-create", {
        body: payload,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Monitor created",
        description: "Your topic monitor has been created and is now active.",
      });
      queryClient.invalidateQueries({ queryKey: ["topic-monitors"] });
      setIsDialogOpen(false);
      setName("");
      setCategory("");
      setDescription("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create monitor",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const checkUpdatesMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("parallel-topic-monitor-poller");
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Checking for updates",
        description: "Your monitors are being checked for new updates.",
      });
      queryClient.invalidateQueries({ queryKey: ["topic-monitors"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to check updates",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const updateMonitorMutation = useMutation({
    mutationFn: async ({ id, name, category, description }: { id: string; name: string; category: string; description?: string }) => {
      const { error } = await supabase
        .from("topic_monitors")
        .update({ name, category, description })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Monitor updated",
        description: "Your topic monitor has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["topic-monitors"] });
      setEditDialogOpen(false);
      setSelectedMonitor(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update monitor",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const deleteMonitorMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("topic_monitors")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Monitor deleted",
        description: "Topic monitor deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["topic-monitors"] });
      setDeleteDialogOpen(false);
      setSelectedMonitor(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete monitor",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMonitorMutation.mutate({
      name,
      category,
      description: description || undefined,
    });
  };

  const handleEdit = (monitor: any) => {
    setSelectedMonitor(monitor);
    setName(monitor.name);
    setCategory(monitor.category);
    setDescription(monitor.description || "");
    setEditDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMonitor) {
      updateMonitorMutation.mutate({
        id: selectedMonitor.id,
        name,
        category,
        description: description || undefined,
      });
    }
  };

  const handleDelete = (monitor: any) => {
    setSelectedMonitor(monitor);
    setDeleteDialogOpen(true);
  };

  // Auto-poll for monitor updates every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      checkUpdatesMutation.mutate();
    }, 300000); // 5 minutes

    return () => clearInterval(interval);
  }, []);

  return (
    <DashboardLayout>
      <DashboardPage
        title="Topic Monitors"
        description="Continuous monitoring of topics with automatic update notifications"
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Monitors" },
        ]}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => checkUpdatesMutation.mutate()}
              disabled={checkUpdatesMutation.isPending}
            >
              {checkUpdatesMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Check for Updates
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  New Monitor
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Topic Monitor</DialogTitle>
                <DialogDescription>
                  Set up continuous monitoring for a topic and receive automatic updates
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Monitor Name *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. AI Regulation Updates"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {MONITOR_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="description">Description (optional)</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What should this monitor track?"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMonitorMutation.isPending}>
                    {createMonitorMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    Create Monitor
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        }
      >
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !monitors || monitors.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center">
            <p className="text-muted-foreground mb-4">No monitors yet</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Monitor
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {monitors.map((monitor: any) => {
              const updateCount = monitor.monitor_updates?.[0]?.count || 0;
              return (
                <div key={monitor.id} className="rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {monitor.status === "active" ? (
                          <Bell className="h-4 w-4 text-green-500" />
                        ) : (
                          <BellOff className="h-4 w-4 text-gray-500" />
                        )}
                        <h3 className="text-lg font-semibold">{monitor.name}</h3>
                      </div>
                      {monitor.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {monitor.description}
                        </p>
                      )}
                      <Badge variant="outline" className="mt-2">
                        {monitor.category}
                      </Badge>
                    </div>
                    <Badge variant={monitor.status === "active" ? "default" : "secondary"}>
                      {monitor.status}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{updateCount} {updateCount === 1 ? "update" : "updates"}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(monitor)}
                        className="text-primary hover:text-primary hover:bg-primary/10"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(monitor)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Link
                        to={`/premium/monitors/${monitor.id}`}
                        className="text-primary hover:underline text-sm"
                      >
                        View updates
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Topic Monitor</DialogTitle>
              <DialogDescription>
                Update your topic monitor details
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Monitor Name *</Label>
                <Input
                  id="edit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. AI Regulation Updates"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-category">Category *</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONITOR_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-description">Description (optional)</Label>
                <Textarea
                  id="edit-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What should this monitor track?"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMonitorMutation.isPending}>
                  {updateMonitorMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Monitor</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{selectedMonitor?.name}"? This action cannot be undone and all associated updates will be removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => selectedMonitor && deleteMonitorMutation.mutate(selectedMonitor.id)}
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
