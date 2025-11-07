import { DashboardLayout } from "@/components/DashboardLayout";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CheckCircle, XCircle, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminTools() {
  useRequireAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tools, isLoading } = useQuery({
    queryKey: ["admin-tools"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("c1_tools")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const testToolMutation = useMutation({
    mutationFn: async (toolId: string) => {
      const { data, error } = await supabase.functions.invoke("test-tool", {
        body: { toolId },
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data, toolId) => {
      queryClient.invalidateQueries({ queryKey: ["admin-tools"] });
      
      if (data.success) {
        toast({
          title: "Test Passed",
          description: `${data.tool} tested successfully!`,
        });
      } else {
        toast({
          title: "Test Failed",
          description: data.error || "Unknown error",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Test Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from("c1_tools")
        .update({ is_active: !isActive })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tools"] });
      toast({
        title: "Success",
        description: "Tool status updated",
      });
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Tool Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage external API tools for C1 reports
          </p>
        </div>

        <div className="grid gap-4">
          {tools?.map((tool) => (
            <Card key={tool.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold">{tool.name}</h3>
                    <span className="px-2 py-1 text-xs rounded-full bg-secondary">
                      {tool.provider}
                    </span>
                    {tool.test_passed && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                    {tool.last_test_at && !tool.test_passed && (
                      <XCircle className="w-5 h-5 text-destructive" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {tool.description}
                  </p>
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span>Category: {tool.category}</span>
                    <span>•</span>
                    <span>
                      API Key: {tool.api_key_env_var || "Not required"}
                    </span>
                  </div>
                  {tool.last_test_at && (
                    <p className="text-xs text-muted-foreground">
                      Last tested:{" "}
                      {new Date(tool.last_test_at).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => testToolMutation.mutate(tool.id)}
                    disabled={testToolMutation.isPending}
                  >
                    {testToolMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Test
                  </Button>
                  <Button
                    variant={tool.is_active ? "destructive" : "default"}
                    size="sm"
                    onClick={() =>
                      toggleActiveMutation.mutate({
                        id: tool.id,
                        isActive: tool.is_active,
                      })
                    }
                    disabled={toggleActiveMutation.isPending}
                  >
                    {tool.is_active ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
