import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ProcessReportChartsButton } from "@/components/ProcessReportChartsButton";

type ResearchReport = {
  id: string;
  user_id: string;
  title: string;
  question: string;
  status: string;
  run_id: string | null;
  output_data: any;
  error_message: string | null;
  progress_stage: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  completed: "default",
  running: "secondary",
  queued: "outline",
  failed: "destructive",
};

const REPORT_CATEGORIES = [
  { value: "markets-finance", label: "Markets & Investment & Finance" },
  { value: "companies-products", label: "Companies & Products" },
  { value: "history-society", label: "History & Society" },
  { value: "healthcare", label: "Healthcare" },
  { value: "compliance-regulatory", label: "Compliance & Regulatory" },
  { value: "science-technology", label: "Science & Technology" },
  { value: "miscellaneous", label: "Miscellaneous" },
];

export default function PremiumDeepResearch() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("");
  const [timeFocus, setTimeFocus] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports, isLoading } = useQuery<ResearchReport[]>({
    queryKey: ["research-reports"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("research_reports")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as ResearchReport[];
    },
    refetchInterval: (query) => {
      const hasRunning = query.state.data?.some((r) => 
        r.status === "running" || r.status === "queued"
      );
      return hasRunning ? 5000 : false;
    },
  });

  const createReportMutation = useMutation({
    mutationFn: async (payload: { title: string; question: string; report_category?: string; time_focus?: string; target_audience?: string }) => {
      const { data, error } = await supabase.functions.invoke("parallel-deep-research", {
        body: payload,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Research started",
        description: "Your deep research report is being generated in the background. This can take up to an hour for comprehensive reports. You can navigate away - you'll be notified when it's complete.",
      });
      queryClient.invalidateQueries({ queryKey: ["research-reports"] });
      setIsDialogOpen(false);
      setTitle("");
      setQuestion("");
      setCategory("");
      setTimeFocus("");
      setTargetAudience("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to start research",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReportMutation.mutate({
      title,
      question,
      report_category: category || undefined,
      time_focus: timeFocus || undefined,
      target_audience: targetAudience || undefined,
    });
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Deep research"
        description="Premium ultra-processor research reports with chart-ready outputs."
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Deep Research" },
        ]}
        actions={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Report
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Deep Research Report</DialogTitle>
                <DialogDescription>
                  Define your research question. The AI will generate a comprehensive report with analysis and charts.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Report Title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. UK EV market outlook 2026"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="category">Report Category *</Label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {REPORT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="question">Research Question *</Label>
                  <Textarea
                    id="question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="What specific question should this research answer?"
                    rows={3}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="time-focus">Time Focus (optional)</Label>
                  <Input
                    id="time-focus"
                    value={timeFocus}
                    onChange={(e) => setTimeFocus(e.target.value)}
                    placeholder="e.g. 2025-2027, next 5 years"
                  />
                </div>
                <div>
                  <Label htmlFor="audience">Target Audience (optional)</Label>
                  <Input
                    id="audience"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="e.g. investors, executives, technical audience"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createReportMutation.isPending}>
                    {createReportMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    Create Report
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !reports || reports.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center">
            <p className="text-muted-foreground mb-4">No research reports yet</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Report
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.map((report) => (
              <div key={report.id} className="rounded-lg border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{report.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {report.question}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {report.status === "completed" && (
                      <ProcessReportChartsButton 
                        reportId={report.id}
                        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["research-reports"] })}
                      />
                    )}
                    <Badge variant={statusVariant[report.status] ?? "outline"}>
                      {report.status}
                    </Badge>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                  <span>Created {new Date(report.created_at).toLocaleDateString("en-GB")}</span>
                  <Link
                    to={`/premium/deep-research/${report.id}`}
                    className="text-primary hover:underline"
                  >
                    {report.status === "completed" ? "View report" : "View status"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardPage>
    </DashboardLayout>
  );
}
