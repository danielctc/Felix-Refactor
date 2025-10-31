import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PromptRow, PromptScope, UpsertPromptInput } from "./hooks";
import { computeSha256 } from "./utils";

const scopeOptions: PromptScope[] = ["global", "tenant", "type"];

const promptFormSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    version: z.coerce.number().int().min(1, "Version must be a positive integer"),
    scope: z.enum(scopeOptions),
    tenant_id: z.string().optional(),
    type: z.string().optional(),
    content: z.string().min(1, "Content is required"),
    is_active: z.boolean().default(true),
  })
  .superRefine((values, ctx) => {
    if (values.scope === "tenant" && !values.tenant_id?.trim()) {
      ctx.addIssue({
        path: ["tenant_id"],
        code: z.ZodIssueCode.custom,
        message: "Tenant ID is required for tenant scope",
      });
    }

    if (values.scope === "type" && !values.type?.trim()) {
      ctx.addIssue({
        path: ["type"],
        code: z.ZodIssueCode.custom,
        message: "Type is required for type scope",
      });
    }
  });

type PromptFormValues = z.infer<typeof promptFormSchema>;

type Mode = "create" | "edit";

interface PromptsDrawerProps {
  open: boolean;
  mode: Mode;
  prompt?: PromptRow;
  prompts: PromptRow[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UpsertPromptInput) => Promise<void>;
  isSubmitting?: boolean;
}

const defaultValues: PromptFormValues = {
  name: "",
  version: 1,
  scope: "global",
  tenant_id: "",
  type: "",
  content: "",
  is_active: true,
};

const formatScopeHelper = (scope: PromptScope) => {
  if (scope === "global") return "Global";
  if (scope === "tenant") return "Tenant";
  return "Type";
};

const sanitizeString = (value?: string | null) => value?.trim() || "";

const toNullable = (value?: string | null) => {
  const trimmed = value?.trim() ?? "";
  return trimmed.length === 0 ? null : trimmed;
};

export const PromptsDrawer = ({
  open,
  mode,
  prompt,
  prompts,
  onOpenChange,
  onSubmit,
  isSubmitting,
}: PromptsDrawerProps) => {
  const [shaPreview, setShaPreview] = useState<string>(prompt?.sha256 ?? "");
  const form = useForm<PromptFormValues>({
    resolver: zodResolver(promptFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      if (mode === "edit" && prompt) {
        form.reset({
          name: prompt.name,
          version: prompt.version,
          scope: prompt.scope,
          tenant_id: sanitizeString(prompt.tenant_id),
          type: sanitizeString(prompt.type),
          content: prompt.content,
          is_active: prompt.is_active,
        });
        setShaPreview(prompt.sha256);
      } else {
        form.reset(defaultValues);
        setShaPreview("");
      }
    }
  }, [open, mode, prompt, form]);

  const contentValue = form.watch("content");

  useEffect(() => {
    let cancelled = false;

    const resolveSha = async () => {
      if (!contentValue) {
        setShaPreview("");
        return;
      }

      try {
        const hash = await computeSha256(contentValue);
        if (!cancelled) {
          setShaPreview(hash);
        }
      } catch (error) {
        console.error("Failed to compute SHA-256", error);
      }
    };

    resolveSha();

    return () => {
      cancelled = true;
    };
  }, [contentValue]);

  const watchedScope = form.watch("scope");
  const watchedTenant = form.watch("tenant_id");
  const watchedType = form.watch("type");
  const watchedActive = form.watch("is_active");

  const hasActiveConflict = useMemo(() => {
    if (!watchedActive) return false;

    const tenantId = toNullable(watchedTenant);
    const typeValue = toNullable(watchedType);

    return prompts.some((existing) => {
      if (!existing.is_active) return false;
      if (mode === "edit" && prompt && existing.id === prompt.id) {
        return false;
      }

      return (
        existing.prompt_key === (prompt?.prompt_key ?? "universal_report") &&
        existing.scope === watchedScope &&
        (existing.tenant_id ?? null) === tenantId &&
        (existing.type ?? null) === typeValue
      );
    });
  }, [watchedActive, watchedTenant, watchedType, watchedScope, prompts, mode, prompt]);

  const handleSubmit = async (values: PromptFormValues) => {
    if (values.is_active) {
      const tenantId = toNullable(values.tenant_id);
      const typeValue = toNullable(values.type);
      const conflicting = prompts.find((existing) => {
        if (!existing.is_active) return false;
        if (mode === "edit" && prompt && existing.id === prompt.id) return false;

        return (
          existing.prompt_key === (prompt?.prompt_key ?? "universal_report") &&
          existing.scope === values.scope &&
          (existing.tenant_id ?? null) === tenantId &&
          (existing.type ?? null) === typeValue
        );
      });

      if (conflicting) {
        form.setError("is_active", {
          type: "manual",
          message: "An active prompt already exists for this scope",
        });
        return;
      }
    }

    const sha256 = values.content ? await computeSha256(values.content) : "";

    const payload: UpsertPromptInput = {
      id: prompt?.id,
      prompt_key: prompt?.prompt_key ?? "universal_report",
      name: values.name.trim(),
      version: values.version,
      scope: values.scope,
      tenant_id: toNullable(values.tenant_id),
      type: toNullable(values.type),
      content: values.content,
      sha256,
      is_active: values.is_active,
    };

    await onSubmit(payload);
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[95vh]">
        <DrawerHeader>
          <DrawerTitle>
            {mode === "edit" ? `Edit prompt — ${prompt?.name ?? ""}` : "Create prompt"}
          </DrawerTitle>
          <DrawerDescription>
            {mode === "edit"
              ? "Update the prompt details. Saved changes update versioning and hashes."
              : "Define a new system prompt for the universal report builder."}
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-6 pb-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col">
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Universal report base" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="version"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Version</FormLabel>
                          <FormControl>
                            <Input type="number" min={1} {...field} />
                          </FormControl>
                          <FormDescription>Increment when publishing new behaviour.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="scope"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scope</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select scope" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {scopeOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {formatScopeHelper(option)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Determines how the prompt is resolved at build time.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tenant_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant</FormLabel>
                          <FormControl>
                            <Input placeholder="Tenant UUID" {...field} />
                          </FormControl>
                          <FormDescription>
                            Required when scope is tenant. Leave blank for global prompts.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type</FormLabel>
                          <FormControl>
                            <Input placeholder="technology" {...field} />
                          </FormControl>
                          <FormDescription>
                            Required when scope is type. Optional otherwise.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Content</FormLabel>
                        <FormControl>
                          <Textarea rows={12} className="font-mono text-sm" {...field} />
                        </FormControl>
                        <FormDescription>
                          Provide the full system prompt. Hashes are computed automatically.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    <FormItem>
                      <FormLabel>SHA-256</FormLabel>
                      <Input value={shaPreview} readOnly className="font-mono text-xs" />
                      <FormDescription>
                        Hash updates as you edit the content. Saved hashes are persisted.
                      </FormDescription>
                    </FormItem>
                    <FormField
                      control={form.control}
                      name="is_active"
                      render={({ field }) => (
                        <FormItem className="flex flex-col justify-between">
                          <div>
                            <FormLabel>Active</FormLabel>
                            <FormDescription>
                              Only one prompt per scope/type/tenant can be active at once.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                id="prompt-active"
                              />
                              <label htmlFor="prompt-active" className="text-sm">
                                {field.value ? "Active" : "Inactive"}
                              </label>
                            </div>
                          </FormControl>
                          {hasActiveConflict && (
                            <p className="text-sm text-destructive">
                              Another active prompt already exists for this scope.
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </ScrollArea>
              <DrawerFooter className="mt-6">
                <div className="flex items-center justify-between">
                  <DrawerClose asChild>
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </DrawerClose>
                  <Button type="submit" disabled={isSubmitting}>
                    {mode === "edit" ? "Save changes" : "Create prompt"}
                  </Button>
                </div>
              </DrawerFooter>
            </form>
          </Form>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
