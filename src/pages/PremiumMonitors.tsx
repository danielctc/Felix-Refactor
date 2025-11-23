import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Loader2, Bell, BellOff, RefreshCw } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMonitorMutation.mutate({
      name,
      category,
      description: description || undefined,
    });
  };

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
                  <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                    <span>{updateCount} {updateCount === 1 ? "update" : "updates"}</span>
                    <Link
                      to={`/premium/monitors/${monitor.id}`}
                      className="text-primary hover:underline"
                    >
                      View updates
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DashboardPage>
    </DashboardLayout>
  );
}
