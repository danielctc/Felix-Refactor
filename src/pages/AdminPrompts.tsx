// @ts-nocheck
import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { useToast } from "@/hooks/use-toast";
import {
  usePrompts,
  useCreatePrompt,
  useUpdatePrompt,
  useDeactivatePrompt,
  getAvailableVariables,
  previewPromptSubstitution,
  useRunSampleReport,
  type SampleReportResult,
} from "@/features/reports/usePromptManager";
import { Plus, Edit, Trash2, Eye, Info, PlayCircle, Loader2, Copy } from "lucide-react";
import { seedAgileRolloutPrompts } from "@/features/admin/prompts/seed-agile-prompts";
import { PromptNavigationHelper } from "@/features/admin/prompt-navigation";
import { PromptTester } from "@/features/admin/prompts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function AdminPromptsContent() {
  const { isAdmin, loading } = useRequireAdmin();
  const { data: prompts, isLoading } = usePrompts();
  const createPrompt = useCreatePrompt();
  const updatePrompt = useUpdatePrompt();
  const deactivatePrompt = useDeactivatePrompt();
  const runSampleReport = useRunSampleReport();
  const { toast } = useToast();

  const [newPrompt, setNewPrompt] = useState({
    content: "",
    version: "1.0",
    scope: "global" as "global" | "tenant",
    type: "",
    prompt_key: "universal_report",
    shortTitle: "",
    versionNote: "",
    role: "system",
    controlFrameTemplate: "{}",
  });

  const [editingPrompt, setEditingPrompt] = useState<{
    id: string;
    content: string;
    short_title: string | null;
    version_note: string | null;
    role: string;
    control_frame_template: string | null;
  } | null>(null);

  const [sampleResult, setSampleResult] = useState<SampleReportResult | null>(null);

  const [previewVariables, setPreviewVariables] = useState<Record<string, string>>({
    PRIMARY_COLOR: "221 83% 53%",
    REPORT_TITLE: "Example Report",
    COMPARISON_ITEMS: "AWS, Azure, GCP",
  });

  const [practiceFilter, setPracticeFilter] = useState<string>("all");
  const [cloningPrompt, setCloningPrompt] = useState<{
    id: string;
    content: string;
    short_title: string | null;
    version_note: string | null;
    role: string;
    control_frame_template: string | null;
  } | null>(null);

  const availableVariables = getAvailableVariables();
  const activePrompt = prompts?.find((prompt) => prompt.is_active) ?? null;

  // Filter prompts by practice area
  const filteredPrompts = prompts?.filter((prompt) => {
    if (practiceFilter === "all") return true;
    return prompt.practice_area === practiceFilter;
  });

  if (loading) {
    return null;
  }

  if (!isAdmin) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Access Denied</AlertTitle>
        <AlertDescription>You must be an administrator to manage prompts.</AlertDescription>
      </Alert>
    );
  }

  const handleCreatePrompt = async () => {
    if (!newPrompt.content.trim()) return;

    await createPrompt.mutateAsync({
      content: newPrompt.content,
      version: newPrompt.version,
      scope: newPrompt.scope,
      type: newPrompt.type || undefined,
      prompt_key: newPrompt.prompt_key,
      short_title: newPrompt.shortTitle.trim() ? newPrompt.shortTitle.trim() : null,
      version_note: newPrompt.versionNote.trim() ? newPrompt.versionNote.trim() : null,
      role: newPrompt.role || "system",
      control_frame_template: newPrompt.controlFrameTemplate.trim()
        ? newPrompt.controlFrameTemplate
        : null,
    });

    setNewPrompt({
      content: "",
      version: "1.0",
      scope: "global",
      type: "",
      prompt_key: "universal_report",
      shortTitle: "",
      versionNote: "",
      role: "system",
      controlFrameTemplate: "{}",
    });
  };

  const handleUpdatePrompt = async () => {
    if (!editingPrompt) return;

    await updatePrompt.mutateAsync({
      id: editingPrompt.id,
      content: editingPrompt.content,
      short_title: editingPrompt.short_title?.trim() ? editingPrompt.short_title.trim() : null,
      version_note: editingPrompt.version_note?.trim()
        ? editingPrompt.version_note.trim()
        : null,
      role: editingPrompt.role,
      control_frame_template: editingPrompt.control_frame_template?.trim()
        ? editingPrompt.control_frame_template
        : null,
    });

    setEditingPrompt(null);
  };

  const handleRunSampleReport = async () => {
    if (!activePrompt) {
      toast({
        title: "No active prompt",
        description: "Activate a prompt before running the sample report.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await runSampleReport.mutateAsync(activePrompt.id);
      setSampleResult(result);
    } catch (error) {
      console.error("Sample report execution failed", error);
    }
  };

  const handleSeedAgilePrompts = async () => {
    try {
      const results = await seedAgileRolloutPrompts();
      const successCount = results.filter((r) => r.success).length;
      const errorCount = results.filter((r) => !r.success).length;

      toast({
        title: "Agile prompts seeded",
        description: `${successCount} prompts created successfully${errorCount > 0 ? `, ${errorCount} failed` : ""}`,
      });
    } catch (error) {
      toast({
        title: "Seeding failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleClonePrompt = async () => {
    if (!cloningPrompt) return;

    // Create a new prompt based on the cloned one
    await createPrompt.mutateAsync({
      content: cloningPrompt.content,
      version: "1.0",
      scope: "global",
      type: editingPrompt?.role === "system" ? "practice_cloned" : undefined,
      prompt_key: `cloned_${Date.now()}`,
      short_title: `${cloningPrompt.short_title || "Cloned Prompt"} (Copy)`,
      version_note: `Cloned from original prompt`,
      role: cloningPrompt.role,
      control_frame_template: cloningPrompt.control_frame_template,
    });

    setCloningPrompt(null);
    toast({
      title: "Prompt cloned",
      description: "You can now edit the cloned prompt",
    });
  };

  return (
    <DashboardPage
      title="Master Prompt Manager"
      description="Create and manage master prompts with variable substitution for dynamic report generation"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Master Prompts" },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSeedAgilePrompts}>
            <Plus className="mr-2 h-4 w-4" />
            Seed Agile Templates
          </Button>
          <Button
            variant="outline"
            onClick={() => setSampleResult(null)}
            disabled={!sampleResult}
          >
            Clear preview
          </Button>
          <Button onClick={handleRunSampleReport} disabled={runSampleReport.isPending}>
            {runSampleReport.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <PlayCircle className="mr-2 h-4 w-4" />
            )}
            Run sample report
          </Button>
        </div>
      }
    >
      <PromptNavigationHelper />

      {sampleResult && (
        <Card>
          <CardHeader>
            <CardTitle>Sample run output</CardTitle>
            <CardDescription>
              Preview generated using <strong className="font-semibold">{sampleResult.control_frame.name}</strong> and the
              active prompt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">Prompt</h3>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>Version {sampleResult.prompt.version}</span>
                    <Badge variant="outline">{sampleResult.prompt.scope}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                    {sampleResult.prompt.preview}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">Control frame</h3>
                <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                    <span>{sampleResult.control_frame.persona}</span>
                    <Badge variant="secondary">{sampleResult.control_frame.subject.report_type}</Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {sampleResult.control_frame.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Focus: {sampleResult.control_frame.subject.title} ({sampleResult.control_frame.subject.timeframe})
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {sampleResult.run.sections.map((section) => {
                const statusVariant =
                  section.validation.status === "passed"
                    ? "secondary"
                    : section.validation.status === "warning"
                      ? "outline"
                      : "destructive";
                const statusLabel =
                  section.validation.status === "passed"
                    ? "Passed"
                    : section.validation.status === "warning"
                      ? "Warning"
                      : "Failed";

                return (
                  <div key={section.key} className="rounded-lg border bg-background p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold">{section.title}</h3>
                      <Badge variant={statusVariant}>{statusLabel}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{section.summary}</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                      {section.insights.map((insight, index) => (
                        <li key={`${section.key}-insight-${index}`}>{insight}</li>
                      ))}
                    </ul>
                    {section.validation.message && (
                      <p className="text-xs text-muted-foreground">{section.validation.message}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Tool logs</h3>
                <p className="text-xs text-muted-foreground">
                  Total duration: {(sampleResult.run.duration_ms / 1000).toFixed(1)}s
                </p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {sampleResult.run.tool_logs.map((log) => (
                  <div key={`${log.tool}-${log.duration_ms}`} className="rounded-lg border bg-background p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{log.tool}</p>
                        <p className="text-xs text-muted-foreground">{(log.duration_ms / 1000).toFixed(2)}s</p>
                      </div>
                      <Badge variant={log.status === "success" ? "secondary" : "destructive"}>
                        {log.status === "success" ? "Success" : "Error"}
                      </Badge>
                    </div>
                    <pre className="whitespace-pre-wrap rounded-md border bg-muted/60 p-3 text-xs text-muted-foreground">
                      {log.raw_output}
                    </pre>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-semibold">Validation checks</h3>
              {sampleResult.run.validation_failures.length === 0 ? (
                <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700">
                  <AlertTitle>All checks passed</AlertTitle>
                  <AlertDescription>
                    The sample run satisfied all schema and compliance guards for the current control frame.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-2">
                  {sampleResult.run.validation_failures.map((failure, index) => (
                    <Alert
                      key={`${failure.name}-${index}`}
                      variant={failure.severity === "error" ? "destructive" : "default"}
                    >
                      <AlertTitle className="flex items-center justify-between text-sm font-semibold">
                        <span>{failure.name}</span>
                        <Badge variant={failure.severity === "error" ? "destructive" : "outline"}>
                          {failure.severity === "error" ? "Error" : "Warning"}
                        </Badge>
                      </AlertTitle>
                      <AlertDescription className="text-sm text-muted-foreground">
                        {failure.message}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">Existing Prompts</TabsTrigger>
          <TabsTrigger value="create">Create New</TabsTrigger>
          <TabsTrigger value="variables">Available Variables</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <Label htmlFor="practice-filter">Filter by Practice Area:</Label>
            <Select value={practiceFilter} onValueChange={setPracticeFilter}>
              <SelectTrigger id="practice-filter" className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Practice Areas</SelectItem>
                <SelectItem value="agile">Agile & Scrum</SelectItem>
                <SelectItem value="devsecops">DevSecOps</SelectItem>
                <SelectItem value="cloud">Cloud Migration</SelectItem>
                <SelectItem value="data_governance">Data Governance</SelectItem>
                <SelectItem value="platform_engineering">Platform Engineering</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <Card>
              <CardContent className="pt-6">Loading prompts...</CardContent>
            </Card>
          ) : filteredPrompts && filteredPrompts.length > 0 ? (
            filteredPrompts.map((prompt) => (
              <Card key={prompt.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {prompt.short_title || prompt.prompt_key}
                        <Badge className="ml-2" variant={prompt.is_active ? "default" : "secondary"}>
                          {prompt.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <Badge className="ml-2" variant="outline">
                          {prompt.scope}
                        </Badge>
                        {prompt.type && (
                          <Badge className="ml-2" variant="outline">
                            {prompt.type}
                          </Badge>
                        )}
                        <Badge className="ml-2" variant="outline">
                          {prompt.role}
                        </Badge>
                        {prompt.practice_area && (
                          <Badge className="ml-2" variant="secondary">
                            {prompt.practice_area}
                          </Badge>
                        )}
                        {prompt.is_template && (
                          <Badge className="ml-2" variant="default">
                            Template
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription>
                        Version {prompt.version}
                        {prompt.version_note ? ` • ${prompt.version_note}` : ""}
                        {" • Created "}
                        {new Date(prompt.created_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>{prompt.short_title || prompt.prompt_key}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <h3 className="text-sm font-semibold text-muted-foreground">Metadata</h3>
                              <dl className="mt-2 grid gap-2 text-sm">
                                <div className="grid grid-cols-3 gap-2">
                                  <dt className="text-muted-foreground">Role</dt>
                                  <dd className="col-span-2 text-foreground">{prompt.role}</dd>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <dt className="text-muted-foreground">Version</dt>
                                  <dd className="col-span-2 text-foreground">{prompt.version}</dd>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <dt className="text-muted-foreground">Version Note</dt>
                                  <dd className="col-span-2 text-foreground">{prompt.version_note || "—"}</dd>
                                </div>
                              </dl>
                            </div>
                            <div>
                              <h3 className="text-sm font-semibold text-muted-foreground">Control Frame</h3>
                              <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                                {prompt.control_frame_template || "—"}
                              </pre>
                            </div>
                            <div>
                              <h3 className="text-sm font-semibold text-muted-foreground">Prompt Content</h3>
                              <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                                {prompt.content}
                              </pre>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <PromptTester
                        promptId={prompt.id}
                        promptVersion={prompt.version}
                        scope={prompt.scope}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCloningPrompt({
                            id: prompt.id,
                            content: prompt.content,
                            short_title: prompt.short_title,
                            version_note: prompt.version_note,
                            role: prompt.role,
                            control_frame_template: prompt.control_frame_template,
                          })
                        }
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setEditingPrompt({
                            id: prompt.id,
                            content: prompt.content,
                            short_title: prompt.short_title,
                            version_note: prompt.version_note,
                            role: prompt.role,
                            control_frame_template: prompt.control_frame_template,
                          })
                        }
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deactivatePrompt.mutate(prompt.id)}
                        disabled={!prompt.is_active}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">Prompt Key</p>
                      <p className="text-sm text-foreground">{prompt.prompt_key}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">Version Note</p>
                      <p className="text-sm text-foreground">{prompt.version_note || "—"}</p>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">Control Frame Template</p>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {prompt.control_frame_template || "—"}
                      </p>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">Prompt Preview</p>
                      <p className="text-sm text-muted-foreground line-clamp-3">{prompt.content}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-muted-foreground">No prompts found. Create your first master prompt!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create New Master Prompt</CardTitle>
              <CardDescription>
                Use variables like {`{{PRIMARY_COLOR}}`}, {`{{REPORT_TITLE}}`}, {`{{COMPARISON_ITEMS}}`} in your
                prompt
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="short-title">Short Title</Label>
                  <Input
                    id="short-title"
                    value={newPrompt.shortTitle}
                    onChange={(e) => setNewPrompt({ ...newPrompt, shortTitle: e.currentTarget.value })}
                    placeholder="Universal Report v1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="version">Version</Label>
                  <Input
                    id="version"
                    value={newPrompt.version}
                    onChange={(e) => setNewPrompt({ ...newPrompt, version: e.currentTarget.value })}
                    placeholder="1.0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="version-note">Version Note</Label>
                  <Input
                    id="version-note"
                    value={newPrompt.versionNote}
                    onChange={(e) => setNewPrompt({ ...newPrompt, versionNote: e.currentTarget.value })}
                    placeholder="Captures universal layout baseline"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scope">Scope</Label>
                  <Select value={newPrompt.scope} onValueChange={(v) => setNewPrompt({ ...newPrompt, scope: v as any })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="global">Global</SelectItem>
                      <SelectItem value="tenant">Tenant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select value={newPrompt.role} onValueChange={(v) => setNewPrompt({ ...newPrompt, role: v })}>
                    <SelectTrigger id="role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">System</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="assistant">Assistant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Report Type (optional)</Label>
                <Input
                  id="type"
                  value={newPrompt.type}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, type: e.currentTarget.value })
                  }
                  placeholder="comparison, vendor, technology..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Prompt Content</Label>
                <Textarea
                  id="content"
                  value={newPrompt.content}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, content: e.currentTarget.value })
                  }
                  placeholder="Enter your master prompt with {{VARIABLE}} placeholders..."
                  rows={15}
                  className="font-mono text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="control-frame">Control Frame JSON Template</Label>
                <Textarea
                  id="control-frame"
                  value={newPrompt.controlFrameTemplate}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, controlFrameTemplate: e.currentTarget.value })
                  }
                  placeholder='{"messages": [{"role": "system", "content": []}]}'
                  rows={10}
                  className="font-mono text-sm"
                />
              </div>

              <Button onClick={handleCreatePrompt} disabled={createPrompt.isPending || !newPrompt.content.trim()}>
                <Plus className="mr-2 h-4 w-4" />
                Create Prompt
              </Button>
            </CardContent>
          </Card>

          {newPrompt.content && (
            <Card>
              <CardHeader>
                <CardTitle>Preview with Variables</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                  {previewPromptSubstitution(newPrompt.content, previewVariables)}
                </pre>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="variables" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Variable Placeholders</CardTitle>
              <CardDescription>
                Use these variables in your prompts - they will be automatically substituted at runtime
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(availableVariables).map(([key, description]) => (
                  <div key={key} className="flex items-start gap-3 p-3 border rounded-lg">
                    <code className="bg-primary/10 text-primary px-2 py-1 rounded text-sm font-mono whitespace-nowrap">
                      {`{{${key}}}`}
                    </code>
                    <p className="text-sm text-muted-foreground flex-1">{description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Example Usage</AlertTitle>
            <AlertDescription className="mt-2 font-mono text-xs">
              Use hsl({`{{PRIMARY_COLOR}}`}) for brand colors in your prompt.
              <br />
              Compare {`{{COMPARISON_ITEMS}}`} across {`{{CONTEXT_COUNT}}`} data points.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      {editingPrompt && (
        <Dialog open={!!editingPrompt} onOpenChange={() => setEditingPrompt(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Edit Prompt</DialogTitle>
              <DialogDescription>Update the prompt content below</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-short-title">Short Title</Label>
                  <Input
                    id="edit-short-title"
                    value={editingPrompt.short_title ?? ""}
                    onChange={(e) =>
                      setEditingPrompt({ ...editingPrompt, short_title: e.currentTarget.value })
                    }
                    placeholder="Universal Report v1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-version-note">Version Note</Label>
                  <Input
                    id="edit-version-note"
                    value={editingPrompt.version_note ?? ""}
                    onChange={(e) =>
                      setEditingPrompt({ ...editingPrompt, version_note: e.currentTarget.value })
                    }
                    placeholder="Captures universal layout baseline"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-role">Role</Label>
                  <Select
                    value={editingPrompt.role}
                    onValueChange={(v) => setEditingPrompt({ ...editingPrompt, role: v })}
                  >
                    <SelectTrigger id="edit-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">System</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="assistant">Assistant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Textarea
                value={editingPrompt.content}
                onChange={(e) =>
                  setEditingPrompt({ ...editingPrompt, content: e.currentTarget.value })
                }
                rows={15}
                className="font-mono text-sm"
              />
              <div className="space-y-2">
                <Label htmlFor="edit-control-frame">Control Frame JSON Template</Label>
                <Textarea
                  id="edit-control-frame"
                  value={editingPrompt.control_frame_template ?? ""}
                  onChange={(e) =>
                    setEditingPrompt({ ...editingPrompt, control_frame_template: e.currentTarget.value })
                  }
                  rows={10}
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingPrompt(null)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdatePrompt} disabled={updatePrompt.isPending}>
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </DashboardPage>
  );
}

export default function AdminPrompts() {
  return (
    <DashboardLayout>
      <AdminPromptsContent />
    </DashboardLayout>
  );
}