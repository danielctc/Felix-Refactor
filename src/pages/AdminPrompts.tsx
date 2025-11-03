import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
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
import {
  usePrompts,
  useCreatePrompt,
  useUpdatePrompt,
  useDeactivatePrompt,
  getAvailableVariables,
  previewPromptSubstitution,
} from "@/features/reports/usePromptManager";
import { Plus, Edit, Trash2, Eye, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function AdminPrompts() {
  const isAdmin = useRequireAdmin();
  const { data: prompts, isLoading } = usePrompts();
  const createPrompt = useCreatePrompt();
  const updatePrompt = useUpdatePrompt();
  const deactivatePrompt = useDeactivatePrompt();

  const [newPrompt, setNewPrompt] = useState({
    content: "",
    version: "1.0",
    scope: "global" as "global" | "tenant",
    type: "",
    prompt_key: "universal_report",
  });

  const [editingPrompt, setEditingPrompt] = useState<{
    id: string;
    content: string;
  } | null>(null);

  const [previewVariables, setPreviewVariables] = useState<Record<string, string>>({
    PRIMARY_COLOR: "221 83% 53%",
    REPORT_TITLE: "Example Report",
    COMPARISON_ITEMS: "AWS, Azure, GCP",
  });

  const availableVariables = getAvailableVariables();

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <Alert variant="destructive">
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>You must be an administrator to manage prompts.</AlertDescription>
        </Alert>
      </DashboardLayout>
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
    });

    setNewPrompt({
      content: "",
      version: "1.0",
      scope: "global",
      type: "",
      prompt_key: "universal_report",
    });
  };

  const handleUpdatePrompt = async () => {
    if (!editingPrompt) return;

    await updatePrompt.mutateAsync({
      id: editingPrompt.id,
      content: editingPrompt.content,
    });

    setEditingPrompt(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Master Prompt Manager</h1>
          <p className="text-muted-foreground mt-2">
            Create and manage master prompts with variable substitution for dynamic report generation.
          </p>
        </div>

        <Tabs defaultValue="list" className="w-full">
          <TabsList>
            <TabsTrigger value="list">Existing Prompts</TabsTrigger>
            <TabsTrigger value="create">Create New</TabsTrigger>
            <TabsTrigger value="variables">Available Variables</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-4">
            {isLoading ? (
              <Card>
                <CardContent className="pt-6">Loading prompts...</CardContent>
              </Card>
            ) : prompts && prompts.length > 0 ? (
              prompts.map((prompt) => (
                <Card key={prompt.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {prompt.prompt_key}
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
                        </CardTitle>
                        <CardDescription>
                          Version {prompt.version} • Created {new Date(prompt.created_at).toLocaleDateString()}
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
                              <DialogTitle>Prompt Content</DialogTitle>
                            </DialogHeader>
                            <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                              {prompt.content}
                            </pre>
                          </DialogContent>
                        </Dialog>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingPrompt({ id: prompt.id, content: prompt.content })}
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
                    <p className="text-sm text-muted-foreground line-clamp-3">{prompt.content}</p>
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
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="version">Version</Label>
                    <Input
                      id="version"
                      value={newPrompt.version}
                      onChange={(e) => setNewPrompt({ ...newPrompt, version: e.target.value })}
                      placeholder="1.0"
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Report Type (optional)</Label>
                  <Input
                    id="type"
                    value={newPrompt.type}
                    onChange={(e) => setNewPrompt({ ...newPrompt, type: e.target.value })}
                    placeholder="comparison, vendor, technology..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="content">Prompt Content</Label>
                  <Textarea
                    id="content"
                    value={newPrompt.content}
                    onChange={(e) => setNewPrompt({ ...newPrompt, content: e.target.value })}
                    placeholder="Enter your master prompt with {{VARIABLE}} placeholders..."
                    rows={15}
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
                <Textarea
                  value={editingPrompt.content}
                  onChange={(e) => setEditingPrompt({ ...editingPrompt, content: e.target.value })}
                  rows={15}
                  className="font-mono text-sm"
                />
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
      </div>
    </DashboardLayout>
  );
}
