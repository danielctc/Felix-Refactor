import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  Eye,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const AUTO_PROMPT_VALUE = "auto";

type PromptRow = Tables<"prompt">;
type AppSettingsRow = Tables<"app_settings">;
type ControlFrameTemplateRow = Tables<"control_frame_templates">;

type PromptOption = {
  id: string;
  versionLabel: string;
  version: string;
  scope: string;
  type: string | null;
  content: string;
  createdAt: string | null;
};

type AdminAppSettings = {
  id: string | null;
  loginUrl: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  defaultPromptVersion: string | null;
  defaultControlFrameTemplateId: string | null;
};

type ControlFrameTemplate = {
  id: string;
  name: string;
  description: string | null;
  version: string;
  content: string;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

type UpdateSettingsPayload = Partial<
  Pick<AdminAppSettings, "defaultPromptVersion" | "defaultControlFrameTemplateId">
>;

type TemplateDraft = {
  id: string;
  name: string;
  version: string;
  description: string | null;
  content: string;
};

const DEFAULT_LOGIN_URL = "/auth";
const DEFAULT_HERO_IMAGE_URL = "https://placehold.co/600x400";
const DEFAULT_HERO_IMAGE_ALT = "Canvas Lens hero image";

const mapPromptToOption = (prompt: PromptRow): PromptOption => ({
  id: prompt.id,
  version: String(prompt.version),
  versionLabel: `Version ${prompt.version}`,
  scope: prompt.scope,
  type: prompt.type,
  content: prompt.content,
  createdAt: prompt.created_at,
});

const mapAppSettings = (row: AppSettingsRow | null): AdminAppSettings => ({
  id: row?.id ?? null,
  loginUrl: row?.login_url ?? DEFAULT_LOGIN_URL,
  heroImageUrl: row?.hero_image_url ?? DEFAULT_HERO_IMAGE_URL,
  heroImageAlt: row?.hero_image_alt ?? DEFAULT_HERO_IMAGE_ALT,
  defaultPromptVersion: row?.default_prompt_version ?? null,
  defaultControlFrameTemplateId: row?.default_control_frame_template_id ?? null,
});

const mapTemplateRow = (row: ControlFrameTemplateRow): ControlFrameTemplate => ({
  id: row.id,
  name: row.name,
  description: row.description,
  version: row.version,
  content: row.content,
  isActive: row.is_active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const fetchAdminAppSettings = async (): Promise<AdminAppSettings> => {
  const { data, error } = await supabase
    .from("app_settings")
    .select(
      "id, login_url, hero_image_url, hero_image_alt, default_prompt_version, default_control_frame_template_id, updated_at",
    )
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle<AppSettingsRow>();

  if (error) {
    throw error;
  }

  return mapAppSettings(data ?? null);
};

const fetchPromptOptions = async (): Promise<PromptOption[]> => {
  const { data, error } = await supabase
    .from("prompt")
    .select("id, version, scope, type, content, created_at")
    .eq("prompt_key", "universal_report")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  const seenVersions = new Set<string>();
  const options: PromptOption[] = [];

  for (const row of data ?? []) {
    const option = mapPromptToOption(row as PromptRow);
    if (seenVersions.has(option.version)) {
      continue;
    }
    seenVersions.add(option.version);
    options.push(option);
  }

  return options;
};

const fetchControlFrameTemplates = async (): Promise<ControlFrameTemplate[]> => {
  const { data, error } = await supabase
    .from("control_frame_templates")
    .select("id, name, description, version, content, is_active, created_at, updated_at")
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => mapTemplateRow(row as ControlFrameTemplateRow));
};

function AdminSettingsContent() {
  const { loading, isAdmin } = useRequireAdmin({ redirectTo: "/home" });
  const queryClient = useQueryClient();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [draft, setDraft] = useState<TemplateDraft | null>(null);

  const appSettingsQuery = useQuery({
    queryKey: ["admin-app-settings"],
    queryFn: fetchAdminAppSettings,
    retry: false,
    enabled: isAdmin,
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Failed to load configuration";
      toast.error(message);
    },
  });

  const promptOptionsQuery = useQuery({
    queryKey: ["admin-prompt-options"],
    queryFn: fetchPromptOptions,
    retry: false,
    enabled: isAdmin,
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Failed to load prompt versions";
      toast.error(message);
    },
  });

  const templatesQuery = useQuery({
    queryKey: ["control-frame-templates"],
    queryFn: fetchControlFrameTemplates,
    retry: false,
    enabled: isAdmin,
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Failed to load control frame templates";
      toast.error(message);
    },
  });

  const appSettings = appSettingsQuery.data;
  const promptOptions = promptOptionsQuery.data ?? [];
  const controlFrameTemplates = templatesQuery.data ?? [];

  const updateSettings = useMutation({
    mutationFn: async (payload: UpdateSettingsPayload) => {
      if (!appSettings?.id) {
        const insertPayload: TablesInsert<"app_settings"> = {
          login_url: appSettings?.loginUrl ?? DEFAULT_LOGIN_URL,
          hero_image_url: appSettings?.heroImageUrl ?? DEFAULT_HERO_IMAGE_URL,
          hero_image_alt: appSettings?.heroImageAlt ?? DEFAULT_HERO_IMAGE_ALT,
          default_prompt_version: payload.defaultPromptVersion ?? null,
          default_control_frame_template_id: payload.defaultControlFrameTemplateId ?? null,
        };

        const { data, error } = await supabase
          .from("app_settings")
          .insert(insertPayload)
          .select(
            "id, login_url, hero_image_url, hero_image_alt, default_prompt_version, default_control_frame_template_id",
          )
          .single<AppSettingsRow>();

        if (error) {
          throw error;
        }

        return mapAppSettings(data);
      }

      const updatePayload: TablesUpdate<"app_settings"> = {};

      if (Object.prototype.hasOwnProperty.call(payload, "defaultPromptVersion")) {
        updatePayload.default_prompt_version = payload.defaultPromptVersion ?? null;
      }

      if (Object.prototype.hasOwnProperty.call(payload, "defaultControlFrameTemplateId")) {
        updatePayload.default_control_frame_template_id = payload.defaultControlFrameTemplateId ?? null;
      }

      const { data, error } = await supabase
        .from("app_settings")
        .update(updatePayload)
        .eq("id", appSettings.id)
        .select(
          "id, login_url, hero_image_url, hero_image_alt, default_prompt_version, default_control_frame_template_id",
        )
        .single<AppSettingsRow>();

      if (error) {
        throw error;
      }

      return mapAppSettings(data);
    },
    onSuccess: (nextSettings) => {
      queryClient.setQueryData(["admin-app-settings"], nextSettings);
      toast.success("Configuration updated");
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Failed to update configuration";
      toast.error(message);
    },
  });

  const updateTemplate = useMutation({
    mutationFn: async (template: TemplateDraft) => {
      const updatePayload: TablesUpdate<"control_frame_templates"> = {
        name: template.name,
        version: template.version,
        description: template.description,
        content: template.content,
      };

      const { data, error } = await supabase
        .from("control_frame_templates")
        .update(updatePayload)
        .eq("id", template.id)
        .select("id, name, description, version, content, is_active, created_at, updated_at")
        .single<ControlFrameTemplateRow>();

      if (error) {
        throw error;
      }

      return mapTemplateRow(data);
    },
    onSuccess: (template) => {
      queryClient.setQueryData<ControlFrameTemplate[]>(["control-frame-templates"], (current) => {
        if (!current) {
          return [template];
        }
        return current.map((item) => (item.id === template.id ? template : item));
      });
      toast.success("Template updated");
      setIsEditOpen(false);
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Failed to update template";
      toast.error(message);
    },
  });

  useEffect(() => {
    if (!isEditOpen) {
      setDraft(null);
    }
  }, [isEditOpen]);

  const selectedPromptValue = useMemo(() => {
    if (!appSettings) {
      return undefined;
    }
    return appSettings.defaultPromptVersion ?? AUTO_PROMPT_VALUE;
  }, [appSettings]);

  const handlePromptVersionChange = (value: string) => {
    if (value === AUTO_PROMPT_VALUE) {
      updateSettings.mutate({ defaultPromptVersion: null });
      return;
    }

    updateSettings.mutate({ defaultPromptVersion: value });
  };

  const handleSetTemplateDefault = (templateId: string | null) => {
    updateSettings.mutate({ defaultControlFrameTemplateId: templateId });
  };

  const handleEditTemplate = (template: ControlFrameTemplate) => {
    setDraft({
      id: template.id,
      name: template.name,
      version: template.version,
      description: template.description,
      content: template.content,
    });
    setIsEditOpen(true);
  };

  const handleDraftChange = <K extends keyof TemplateDraft>(key: K, value: TemplateDraft[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const saveDraft = () => {
    if (!draft) {
      return;
    }
    updateTemplate.mutate(draft);
  };

  const renderPromptSelector = () => {
    if (loading || appSettingsQuery.isPending) {
      return <Skeleton className="h-10 w-full" />;
    }

    if (!appSettings) {
      return <p className="text-sm text-muted-foreground">No configuration record found.</p>;
    }

    return (
      <div className="space-y-2">
        <Label htmlFor="default-prompt-version">Default prompt version</Label>
        <Select
          value={selectedPromptValue}
          onValueChange={handlePromptVersionChange}
          disabled={updateSettings.isPending || promptOptionsQuery.isPending}
        >
          <SelectTrigger id="default-prompt-version" aria-label="Default prompt version">
            <SelectValue placeholder="Select a prompt version" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={AUTO_PROMPT_VALUE}>Use latest active prompt</SelectItem>
            {promptOptions.map((option) => (
              <SelectItem key={option.version} value={option.version}>
                {option.versionLabel} • {option.scope}
                {option.type ? ` (${option.type})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          Choose a specific prompt version to pin builds. Falling back to the latest active prompt if the selected version becomes
          unavailable.
        </p>
      </div>
    );
  };

  const renderTemplates = () => {
    if (templatesQuery.isPending) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      );
    }

    if (!controlFrameTemplates.length) {
      return <p className="text-sm text-muted-foreground">No control frame templates are available yet.</p>;
    }

    return (
      <div className="space-y-4">
        {controlFrameTemplates.map((template) => {
          const isDefault = template.id === appSettings?.defaultControlFrameTemplateId;
          const updatedAgo = template.updatedAt
            ? formatDistanceToNow(new Date(template.updatedAt), { addSuffix: true })
            : null;

          return (
            <Card
              key={template.id}
              className={cn("transition", isDefault && "border-primary/60 shadow-md")}
            >
              <CardHeader className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base font-semibold">
                    {template.name}
                  </CardTitle>
                  <Badge variant="outline">v{template.version}</Badge>
                  {template.isActive ? (
                    <Badge variant="secondary">Active</Badge>
                  ) : (
                    <Badge variant="destructive">Inactive</Badge>
                  )}
                  {isDefault && <Badge>Default</Badge>}
                </div>
                {template.description && (
                  <CardDescription>{template.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p className="line-clamp-3 whitespace-pre-wrap text-muted-foreground">
                  {template.content}
                </p>
                {updatedAgo && <p className="text-xs uppercase tracking-wide">Updated {updatedAgo}</p>}
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Eye className="mr-2 h-4 w-4" /> Preview
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{template.name}</DialogTitle>
                      <DialogDescription>
                        Version {template.version}
                        {template.description ? ` — ${template.description}` : ""}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-auto rounded border bg-muted/40 p-4 font-mono text-sm">
                      <pre className="whitespace-pre-wrap break-words">{template.content}</pre>
                    </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="secondary">
                      Close
                    </Button>
                  </DialogClose>
                </DialogFooter>
                  </DialogContent>
                </Dialog>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditTemplate(template)}
                  disabled={updateTemplate.isPending}
                >
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button
                  variant={isDefault ? "secondary" : "default"}
                  size="sm"
                  onClick={() => handleSetTemplateDefault(isDefault ? null : template.id)}
                  disabled={updateSettings.isPending}
                >
                  {isDefault ? "Clear default" : "Set as default"}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <DashboardPage
      title="Configuration"
      description="Control the default prompt version and manage control frame templates for new builds."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void queryClient.invalidateQueries({ queryKey: ["admin-app-settings"] });
            void queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
            void queryClient.invalidateQueries({ queryKey: ["admin-prompt-options"] });
          }}
          disabled={templatesQuery.isPending || promptOptionsQuery.isPending}
        >
          <SlidersHorizontal className="mr-2 h-4 w-4" /> Refresh data
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr,1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Prompt routing</CardTitle>
            <CardDescription>Choose which master prompt version the build service resolves first.</CardDescription>
          </CardHeader>
          <CardContent>{renderPromptSelector()}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Control frame templates</CardTitle>
            <CardDescription>Review and update the JSON control frames used to structure C1 responses.</CardDescription>
          </CardHeader>
          <CardContent>{renderTemplates()}</CardContent>
        </Card>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit control frame template</DialogTitle>
            <DialogDescription>Update the template metadata and structure. Changes apply immediately on save.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="template-name">Name</Label>
                <Input
                  id="template-name"
                  value={draft.name}
                  onChange={(event) => handleDraftChange("name", event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="template-version">Version</Label>
                <Input
                  id="template-version"
                  value={draft.version}
                  onChange={(event) => handleDraftChange("version", event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="template-description">Description</Label>
                <Input
                  id="template-description"
                  value={draft.description ?? ""}
                  onChange={(event) => handleDraftChange("description", event.target.value || null)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="template-content">Content</Label>
                <Textarea
                  id="template-content"
                  value={draft.content}
                  onChange={(event) => handleDraftChange("content", event.target.value)}
                  className="min-h-[240px] font-mono text-sm"
                />
              </div>
            </div>
          ) : (
            <Skeleton className="h-[320px] w-full" />
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={saveDraft} disabled={updateTemplate.isPending || !draft}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

export default function AdminSettings() {
  return (
    <DashboardLayout>
      <AdminSettingsContent />
    </DashboardLayout>
  );
}
