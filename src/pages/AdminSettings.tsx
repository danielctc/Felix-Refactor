import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";

type AppSettingsRow = Tables<"app_settings">;
type ControlFrameTemplateRow = Tables<"control_frame_templates">;

const fetchAdminAppSettings = async () => {
  const { data, error } = await supabase
    .from("app_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle<AppSettingsRow>();

  if (error) throw error;
  return data;
};

const fetchControlFrameTemplates = async () => {
  const { data, error } = await supabase
    .from("control_frame_templates")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
};

function AdminSettingsContent() {
  const { loading, isAdmin } = useRequireAdmin({ redirectTo: "/home" });
  const queryClient = useQueryClient();
  const [isNewTemplateOpen, setIsNewTemplateOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateVersion, setTemplateVersion] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const [templateContent, setTemplateContent] = useState("");

  const appSettingsQuery = useQuery({
    queryKey: ["admin-app-settings"],
    queryFn: fetchAdminAppSettings,
    enabled: isAdmin,
  });

  const templatesQuery = useQuery({
    queryKey: ["control-frame-templates"],
    queryFn: fetchControlFrameTemplates,
    enabled: isAdmin,
  });

  const appSettings = appSettingsQuery.data;
  const templates = templatesQuery.data ?? [];

  const createTemplateMutation = useMutation({
    mutationFn: async () => {
      const payload: TablesInsert<"control_frame_templates"> = {
        name: templateName,
        version: templateVersion,
        description: templateDescription || null,
        content: templateContent,
        is_active: true,
      };

      const { data, error } = await supabase
        .from("control_frame_templates")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      toast.success("Control frame template created");
      setIsNewTemplateOpen(false);
      setTemplateName("");
      setTemplateVersion("");
      setTemplateDescription("");
      setTemplateContent("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to create template");
    },
  });

  const updateDefaultTemplateMutation = useMutation({
    mutationFn: async (templateId: string | null) => {
      if (!appSettings?.id) {
        const insertPayload: TablesInsert<"app_settings"> = {
          login_url: appSettings?.login_url ?? "/auth",
          hero_image_url: appSettings?.hero_image_url ?? "https://placehold.co/600x400",
          hero_image_alt: appSettings?.hero_image_alt ?? "Canvas Lens hero image",
          default_control_frame_template_id: templateId,
        };

        const { data, error } = await supabase
          .from("app_settings")
          .insert(insertPayload)
          .select()
          .single();

        if (error) throw error;
        return data;
      }

      const { data, error } = await supabase
        .from("app_settings")
        .update({ default_control_frame_template_id: templateId })
        .eq("id", appSettings.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-app-settings"] });
      toast.success("Default template updated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update default template");
    },
  });

  const toggleTemplateActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data, error } = await supabase
        .from("control_frame_templates")
        .update({ is_active: !isActive })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      toast.success("Template status updated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update template");
    },
  });

  if (loading) {
    return null;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Settings"
        description="Configure application settings and control frame templates"
      >
        <div className="space-y-6">
          {/* Default Template Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Default Control Frame Template</CardTitle>
              <CardDescription>
                Select the default template for new reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Label htmlFor="default-template" className="min-w-[150px]">
                    Default Template
                  </Label>
                  <Select
                    value={appSettings?.default_control_frame_template_id ?? "none"}
                    onValueChange={(value) => {
                      updateDefaultTemplateMutation.mutate(value === "none" ? null : value);
                    }}
                  >
                    <SelectTrigger id="default-template" className="flex-1">
                      <SelectValue placeholder="No default template" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No default template</SelectItem>
                      {templates
                        .filter((t) => t.is_active)
                        .map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name} (v{template.version})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Control Frame Templates */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Control Frame Templates</CardTitle>
                  <CardDescription>
                    Manage control frame templates for report generation
                  </CardDescription>
                </div>
                <Dialog open={isNewTemplateOpen} onOpenChange={setIsNewTemplateOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      New Template
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create Control Frame Template</DialogTitle>
                      <DialogDescription>
                        Create a new control frame template for report generation
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={templateName}
                          onChange={(e) => setTemplateName(e.target.value)}
                          placeholder="e.g., UK CIO Sandbox"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="version">Version</Label>
                        <Input
                          id="version"
                          value={templateVersion}
                          onChange={(e) => setTemplateVersion(e.target.value)}
                          placeholder="e.g., 1.0"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={templateDescription}
                          onChange={(e) => setTemplateDescription(e.target.value)}
                          placeholder="Describe this template..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="content">Content (JSON)</Label>
                        <Textarea
                          id="content"
                          value={templateContent}
                          onChange={(e) => setTemplateContent(e.target.value)}
                          placeholder='{"persona": "...", "guardrails": [...]}'
                          className="font-mono"
                          rows={10}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button
                        onClick={() => createTemplateMutation.mutate()}
                        disabled={
                          !templateName ||
                          !templateVersion ||
                          !templateContent ||
                          createTemplateMutation.isPending
                        }
                      >
                        Create Template
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {templates.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No templates created yet. Click "New Template" to create one.
                  </p>
                ) : (
                  templates.map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between rounded-lg border p-4"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{template.name}</h4>
                          <Badge variant="secondary">v{template.version}</Badge>
                          {template.is_active ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="outline">Inactive</Badge>
                          )}
                          {appSettings?.default_control_frame_template_id === template.id && (
                            <Badge variant="default" className="bg-primary">
                              Default
                            </Badge>
                          )}
                        </div>
                        {template.description && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {template.description}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          toggleTemplateActiveMutation.mutate({
                            id: template.id,
                            isActive: template.is_active,
                          })
                        }
                        disabled={toggleTemplateActiveMutation.isPending}
                      >
                        {template.is_active ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}

const AdminSettings = () => {
  return <AdminSettingsContent />;
};

export default AdminSettings;
