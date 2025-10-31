import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FunctionsError, PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type PromptRow = Tables<"prompt">;
export type PromptScope = PromptRow["scope"];

export const PROMPTS_QUERY_KEY = ["admin", "prompts"] as const;

const fetchPrompts = async (): Promise<PromptRow[]> => {
  const { data, error } = await supabase
    .from("prompt")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as PromptRow[];
};

export const usePrompts = () =>
  useQuery<PromptRow[], PostgrestError>({
    queryKey: PROMPTS_QUERY_KEY,
    queryFn: fetchPrompts,
    staleTime: 30_000,
  });

export interface UpsertPromptInput {
  id?: string;
  name: string;
  version: number;
  scope: PromptScope;
  tenant_id: string | null;
  type: string | null;
  content: string;
  sha256: string;
  is_active: boolean;
  prompt_key?: string;
}

interface MutationContext {
  previous?: PromptRow[];
  optimisticId?: string;
}

const deactivateConflicts = (
  prompts: PromptRow[] | undefined,
  reference: Pick<UpsertPromptInput, "prompt_key" | "scope" | "tenant_id" | "type"> & { id?: string },
  activeId?: string,
) => {
  if (!prompts) return prompts;
  const promptKey = reference.prompt_key ?? "universal_report";
  return prompts.map((prompt) => {
    if (prompt.id === activeId) {
      return prompt;
    }
    const matchesScope =
      prompt.prompt_key === promptKey &&
      prompt.scope === reference.scope &&
      (prompt.type ?? null) === (reference.type ?? null) &&
      (prompt.tenant_id ?? null) === (reference.tenant_id ?? null);

    if (!matchesScope) {
      return prompt;
    }

    return {
      ...prompt,
      is_active: false,
    };
  });
};

export const useUpsertPrompt = () => {
  const queryClient = useQueryClient();

  return useMutation<PromptRow, PostgrestError, UpsertPromptInput, MutationContext>({
    mutationFn: async ({ id, prompt_key, ...payload }) => {
      const promptKey = prompt_key ?? "universal_report";
      const basePayload = {
        prompt_key: promptKey,
        name: payload.name,
        version: payload.version,
        scope: payload.scope,
        tenant_id: payload.tenant_id,
        type: payload.type,
        content: payload.content,
        sha256: payload.sha256,
        is_active: payload.is_active,
      };

      if (id) {
        const { data, error } = await supabase
          .from("prompt")
          .update(basePayload)
          .eq("id", id)
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data as PromptRow;
      }

      const { data, error } = await supabase
        .from("prompt")
        .insert(basePayload)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data as PromptRow;
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: PROMPTS_QUERY_KEY });
      const previous = queryClient.getQueryData<PromptRow[]>(PROMPTS_QUERY_KEY);

      const now = new Date().toISOString();
      const promptKey = variables.prompt_key ?? "universal_report";
      const optimisticId = variables.id ?? `temp-${Date.now()}`;

      const optimisticPrompt: PromptRow = {
        id: optimisticId,
        prompt_key: promptKey,
        name: variables.name,
        scope: variables.scope,
        tenant_id: variables.tenant_id,
        type: variables.type,
        version: variables.version,
        sha256: variables.sha256,
        content: variables.content,
        is_active: variables.is_active,
        created_at:
          previous?.find((prompt) => prompt.id === variables.id)?.created_at ?? now,
        updated_at: now,
      };

      const deactivated = deactivateConflicts(previous, variables, optimisticId);

      const next = (deactivated ?? []).map((prompt) =>
        prompt.id === optimisticId ? { ...prompt, ...optimisticPrompt } : prompt,
      );

      const hasExisting = previous?.some((prompt) => prompt.id === optimisticId);
      const updatedList = hasExisting
        ? next
        : [optimisticPrompt, ...(next.length > 0 ? next : previous ?? [])];

      queryClient.setQueryData(PROMPTS_QUERY_KEY, updatedList);

      return { previous, optimisticId };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROMPTS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: (data, _variables, context) => {
      queryClient.setQueryData(PROMPTS_QUERY_KEY, (current) => {
        const existing = current ?? [];
        const idsToRemove = new Set<string>();
        if (context?.optimisticId) {
          idsToRemove.add(context.optimisticId);
        }
        idsToRemove.add(data.id);

        const withoutTemp = existing.filter((prompt) => !idsToRemove.has(prompt.id));

        const cleaned = deactivateConflicts(withoutTemp, data, data.id) ?? [];

        return [data, ...cleaned];
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROMPTS_QUERY_KEY });
    },
  });
};

export const useActivatePrompt = () => {
  const queryClient = useQueryClient();

  return useMutation<PromptRow, PostgrestError, { id: string }>({
    mutationFn: async ({ id }) => {
      const { data, error } = await supabase.rpc("activate_prompt", { prompt_id: id });

      if (error) {
        throw error;
      }

      return data as PromptRow;
    },
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: PROMPTS_QUERY_KEY });
      const previous = queryClient.getQueryData<PromptRow[]>(PROMPTS_QUERY_KEY);
      const target = previous?.find((prompt) => prompt.id === id);
      if (!target) {
        return { previous };
      }

      const now = new Date().toISOString();
      const updated = deactivateConflicts(previous, target, id)?.map((prompt) =>
        prompt.id === id
          ? {
              ...prompt,
              is_active: true,
              updated_at: now,
            }
          : prompt,
      );

      queryClient.setQueryData(PROMPTS_QUERY_KEY, updated);

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROMPTS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(PROMPTS_QUERY_KEY, (current) => {
        const list = current ?? [];
        const filtered = list.filter((prompt) => prompt.id !== data.id);
        const deactivated = deactivateConflicts(filtered, data, data.id) ?? [];
        return [data, ...deactivated];
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROMPTS_QUERY_KEY });
    },
  });
};

export const useDuplicatePrompt = () => {
  const queryClient = useQueryClient();

  return useMutation<PromptRow, PostgrestError, { id: string }>({
    mutationFn: async ({ id }) => {
      const { data, error } = await supabase.rpc("duplicate_prompt", { prompt_id: id });

      if (error) {
        throw error;
      }

      return data as PromptRow;
    },
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: PROMPTS_QUERY_KEY });
      const previous = queryClient.getQueryData<PromptRow[]>(PROMPTS_QUERY_KEY);

      const source = previous?.find((prompt) => prompt.id === id);
      if (!source) {
        return { previous };
      }

      const optimisticId = `temp-${Date.now()}`;
      const now = new Date().toISOString();

      const optimistic: PromptRow = {
        ...source,
        id: optimisticId,
        is_active: false,
        version: source.version + 1,
        sha256: source.sha256,
        created_at: now,
        updated_at: now,
        name: `${source.name} (copy)`,
      };

      queryClient.setQueryData(PROMPTS_QUERY_KEY, [optimistic, ...(previous ?? [])]);

      return { previous, optimisticId };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROMPTS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(PROMPTS_QUERY_KEY, (current) => [data, ...(current ?? [])]);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROMPTS_QUERY_KEY });
    },
  });
};

export const useRollbackPrompt = () => {
  const queryClient = useQueryClient();

  return useMutation<PromptRow, PostgrestError, { id: string }>({
    mutationFn: async ({ id }) => {
      const { data, error } = await supabase.rpc("rollback_prompt", { prompt_id: id });

      if (error) {
        throw error;
      }

      return data as PromptRow;
    },
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: PROMPTS_QUERY_KEY });
      const previous = queryClient.getQueryData<PromptRow[]>(PROMPTS_QUERY_KEY);
      const now = new Date().toISOString();

      const optimistic = previous?.map((prompt) =>
        prompt.id === id
          ? {
              ...prompt,
              is_active: true,
              updated_at: now,
            }
          : prompt,
      );

      if (optimistic) {
        queryClient.setQueryData(PROMPTS_QUERY_KEY, optimistic);
      }

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROMPTS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(PROMPTS_QUERY_KEY, (current) => {
        const list = current ?? [];
        const filtered = list.filter((prompt) => prompt.id !== data.id);
        return [data, ...filtered];
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROMPTS_QUERY_KEY });
    },
  });
};

type TestBuildError = PostgrestError | FunctionsError | Error;

type TestBuildVariables = {
  prompt: PromptRow;
};

export const useTestBuildPrompt = () =>
  useMutation<unknown, TestBuildError, TestBuildVariables>({
    mutationFn: async ({ prompt }) => {
      const slugBase = prompt.name.toLowerCase().replace(/[^a-z0-9]+/gi, "-");
      const slug = `${slugBase || "prompt"}-${prompt.version}-${Date.now()}`
        .replace(/-+/g, "-")
        .replace(/^-/, "")
        .replace(/-$/, "");

      const { data, error } = await supabase.functions.invoke("build", {
        body: {
          slug,
          subject: prompt.name,
          system_prompt_override: prompt.content,
          tenant_id: prompt.tenant_id ?? undefined,
          report_type: prompt.type ?? undefined,
        },
      });

      if (error) {
        throw error;
      }

      return data;
    },
  });
