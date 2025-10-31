import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreVertical, Pencil, RefreshCw, SquarePlus } from "lucide-react";
import {
  useActivatePrompt,
  useDuplicatePrompt,
  usePrompts,
  useRollbackPrompt,
  useTestBuildPrompt,
  useUpsertPrompt,
  type PromptRow,
  type UpsertPromptInput,
} from "./hooks";
import { PromptsDrawer } from "./PromptsDrawer";
import { toast } from "sonner";

const formatScopeSummary = (prompt: PromptRow) => {
  const base = prompt.scope;
  const details: string[] = [];

  if (prompt.type) {
    details.push(`type:${prompt.type}`);
  }

  if (prompt.tenant_id) {
    details.push(`tenant:${prompt.tenant_id}`);
  }

  return details.length > 0 ? `${base} (${details.join(", ")})` : base;
};

const resolveUpdatedAt = (value: string | null | undefined) => {
  if (!value) return "—";
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return value;
  }
};

const sortPrompts = (prompts: PromptRow[] = []) =>
  [...prompts].sort((a, b) => {
    const aDate = new Date(a.updated_at ?? a.created_at ?? 0).getTime();
    const bDate = new Date(b.updated_at ?? b.created_at ?? 0).getTime();
    return bDate - aDate;
  });

export const PromptsTable = () => {
  const { data, isLoading, isError, error, refetch, isRefetching } = usePrompts();
  const upsertPrompt = useUpsertPrompt();
  const activatePrompt = useActivatePrompt();
  const duplicatePrompt = useDuplicatePrompt();
  const rollbackPrompt = useRollbackPrompt();
  const testBuild = useTestBuildPrompt();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"create" | "edit">("create");
  const [selectedPrompt, setSelectedPrompt] = useState<PromptRow | undefined>();

  const prompts = useMemo(() => sortPrompts(data ?? []), [data]);

  const handleCreateClick = () => {
    setSelectedPrompt(undefined);
    setDrawerMode("create");
    setDrawerOpen(true);
  };

  const handleEditClick = (prompt: PromptRow) => {
    setSelectedPrompt(prompt);
    setDrawerMode("edit");
    setDrawerOpen(true);
  };

  const handleSubmit = async (payload: UpsertPromptInput) => {
    try {
      await upsertPrompt.mutateAsync(payload);
      toast.success(`Prompt ${payload.id ? "updated" : "created"} successfully`);
    } catch (submissionError) {
      const message =
        submissionError &&
        typeof submissionError === "object" &&
        "message" in submissionError &&
        typeof (submissionError as { message?: unknown }).message === "string"
          ? ((submissionError as { message: string }).message ?? "Failed to save prompt")
          : "Failed to save prompt";
      toast.error(message);
      throw submissionError;
    }
  };

  const handleActivate = async (prompt: PromptRow) => {
    try {
      await activatePrompt.mutateAsync({ id: prompt.id });
      toast.success("Prompt activated");
    } catch (activateError) {
      const message =
        activateError &&
        typeof activateError === "object" &&
        "message" in activateError &&
        typeof (activateError as { message?: unknown }).message === "string"
          ? ((activateError as { message: string }).message ?? "Failed to activate prompt")
          : "Failed to activate prompt";
      toast.error(message);
    }
  };

  const handleDuplicate = async (prompt: PromptRow) => {
    try {
      await duplicatePrompt.mutateAsync({ id: prompt.id });
      toast.success("Prompt duplicated");
    } catch (duplicateError) {
      const message =
        duplicateError &&
        typeof duplicateError === "object" &&
        "message" in duplicateError &&
        typeof (duplicateError as { message?: unknown }).message === "string"
          ? ((duplicateError as { message: string }).message ?? "Failed to duplicate prompt")
          : "Failed to duplicate prompt";
      toast.error(message);
    }
  };

  const handleRollback = async (prompt: PromptRow) => {
    try {
      await rollbackPrompt.mutateAsync({ id: prompt.id });
      toast.success("Prompt rolled back");
    } catch (rollbackError) {
      const message =
        rollbackError &&
        typeof rollbackError === "object" &&
        "message" in rollbackError &&
        typeof (rollbackError as { message?: unknown }).message === "string"
          ? ((rollbackError as { message: string }).message ?? "Failed to rollback prompt")
          : "Failed to rollback prompt";
      toast.error(message);
    }
  };

  const handleTestBuild = async (prompt: PromptRow) => {
    try {
      await testBuild.mutateAsync({ prompt });
      toast.success("Build queued using this prompt");
    } catch (testError) {
      const message =
        testError &&
        typeof testError === "object" &&
        "message" in testError &&
        typeof (testError as { message?: unknown }).message === "string"
          ? ((testError as { message: string }).message ?? "Build request failed")
          : "Build request failed";
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <CardTitle>Prompt registry</CardTitle>
          <CardDescription>
            Manage the universal report system prompts and their activation state by scope.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isRefetching || isLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={handleCreateClick}>
            <SquarePlus className="mr-2 h-4 w-4" />
            New prompt
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Separator />
        {isError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error?.message ?? "Unable to load prompts."}
          </div>
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : prompts.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No prompts found. Create one to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>SHA-256</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prompts.map((prompt) => (
                  <TableRow key={prompt.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium leading-tight">{prompt.name}</span>
                        <span className="text-xs uppercase text-muted-foreground">
                          {prompt.prompt_key}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">{formatScopeSummary(prompt)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">{prompt.version}</span>
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      <span className="block font-mono text-xs break-all text-muted-foreground">
                        {prompt.sha256}
                      </span>
                    </TableCell>
                    <TableCell>
                      {prompt.is_active ? (
                        <Badge>Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {resolveUpdatedAt(prompt.updated_at ?? prompt.created_at)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onSelect={() => handleEditClick(prompt)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleActivate(prompt)}>
                            Activate
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleDuplicate(prompt)}>
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleRollback(prompt)}>
                            Rollback
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleTestBuild(prompt)}>
                            Test build
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <PromptsDrawer
        open={drawerOpen}
        mode={drawerMode}
        prompt={selectedPrompt}
        prompts={prompts}
        onOpenChange={setDrawerOpen}
        onSubmit={handleSubmit}
        isSubmitting={upsertPrompt.isPending}
      />
    </Card>
  );
};
