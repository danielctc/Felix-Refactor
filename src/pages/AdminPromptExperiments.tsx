import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card } from "@/components/ui/card";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, Pause, Trophy, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminPromptExperiments() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: experiments, isLoading } = useQuery({
    queryKey: ["prompt-experiments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompt_experiments")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("prompt_experiments")
        .update({ 
          status,
          started_at: status === 'active' ? new Date().toISOString() : undefined
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompt-experiments"] });
      toast({
        title: "Success",
        description: "Experiment status updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      active: "default",
      paused: "secondary",
      completed: "outline",
      draft: "outline",
    };
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>;
  };

  const getWinnerBadge = (winner: string | null, controlScore: number | null, variantScore: number | null) => {
    if (!winner) return <Badge variant="outline">Running</Badge>;
    if (winner === "inconclusive") return <Badge variant="secondary">Inconclusive</Badge>;
    
    const winnerScore = winner === "control" ? controlScore : variantScore;
    const improvement = controlScore && variantScore 
      ? Math.abs((variantScore - controlScore) / controlScore * 100).toFixed(1)
      : null;

    return (
      <Badge className="bg-green-500">
        <Trophy className="h-3 w-3 mr-1" />
        {winner === "control" ? "Control" : "Variant"}
        {improvement && ` (+${improvement}%)`}
      </Badge>
    );
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Prompt A/B Experiments"
        description="Test and optimize prompt variations with automated experiments"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Experiments" },
        ]}
      >
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Experiment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Split</TableHead>
                <TableHead>Control Reports</TableHead>
                <TableHead>Variant Reports</TableHead>
                <TableHead>Control Score</TableHead>
                <TableHead>Variant Score</TableHead>
                <TableHead>Winner</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 10 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : experiments && experiments.length > 0 ? (
                experiments.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="truncate">{exp.experiment_name}</div>
                      {exp.description && (
                        <div className="text-xs text-muted-foreground truncate">{exp.description}</div>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(exp.status)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{exp.report_type || "All"}</Badge>
                    </TableCell>
                    <TableCell>{Math.round((exp.traffic_split || 0.5) * 100)}%</TableCell>
                    <TableCell>{exp.control_reports}</TableCell>
                    <TableCell>{exp.variant_reports}</TableCell>
                    <TableCell>
                      {exp.control_avg_score ? (
                        <span className="font-mono">{(exp.control_avg_score * 100).toFixed(1)}%</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {exp.variant_avg_score ? (
                        <span className="font-mono">{(exp.variant_avg_score * 100).toFixed(1)}%</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {getWinnerBadge(exp.winner, exp.control_avg_score, exp.variant_avg_score)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {exp.status === "active" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStatusMutation.mutate({ id: exp.id, status: "paused" })}
                          >
                            <Pause className="h-3 w-3" />
                          </Button>
                        ) : exp.status === "paused" || exp.status === "draft" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStatusMutation.mutate({ id: exp.id, status: "active" })}
                          >
                            <Play className="h-3 w-3" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground">
                    No experiments configured yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>

        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            How Experiments Work
          </h3>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Create experiments in the database with control and variant prompts</li>
            <li>Set traffic split (e.g., 50% to each variant)</li>
            <li>Reports are automatically assigned to experiments based on type and traffic split</li>
            <li>Quality scores determine which variant performs better</li>
            <li>Winning prompts can be promoted to production</li>
          </ul>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
