import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables } from "@/integrations/supabase/types";

type UserProfilesRow = Tables<"user_profiles">;
export type ProfileStatus = Enums<"profile_status">;

export type ProfileRow = UserProfilesRow & {
  status?: ProfileStatus | null;
  email?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  job_title?: string | null;
  created_at?: string | null;
};

export interface AdminUserRecord {
  profile: ProfileRow;
  isAdmin: boolean;
}

export type AdminUsersErrorContext = "user_profiles" | "user_roles";

export type AdminUsersError = PostgrestError & {
  context?: AdminUsersErrorContext;
};

const ADMIN_USERS_QUERY_KEY = ["admin-users"] as const;
const DEFAULT_STATUS: ProfileStatus = "pending";

const fetchAdminUsers = async (): Promise<AdminUserRecord[]> => {
  const [profilesResult, rolesResult] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("*")
      .order("updated_at", { ascending: true }),
    supabase.from("user_roles").select("user_id, role"),
  ]);

  if (profilesResult.error) {
    throw Object.assign(profilesResult.error, {
      context: "user_profiles" as AdminUsersErrorContext,
    });
  }

  if (rolesResult.error) {
    throw Object.assign(rolesResult.error, {
      context: "user_roles" as AdminUsersErrorContext,
    });
  }

  const adminSet = new Set(
    (rolesResult.data ?? [])
      .filter((role) => role.role === "admin")
      .map((role) => role.user_id),
  );

  return (profilesResult.data ?? []).map((profile) => {
    const profileId = profile.user_id ?? (profile as { id?: string | null }).id ?? "";

    return {
      profile: {
        ...profile,
        status: (profile.status ?? DEFAULT_STATUS) as ProfileStatus,
      },
      isAdmin: adminSet.has(profileId),
    };
  });
};

export const useAdminUsers = () =>
  useQuery<AdminUserRecord[], AdminUsersError>({
    queryKey: ADMIN_USERS_QUERY_KEY,
    queryFn: fetchAdminUsers,
    staleTime: 1000 * 30,
  });

export const useUpdateProfileStatus = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    PostgrestError,
    { userId: string; status: ProfileStatus },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId, status }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ status })
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
    },
    onMutate: async ({ userId, status }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).map((record) => {
          const recordId =
            record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";

          return recordId === userId
            ? { ...record, profile: { ...record.profile, status } }
            : record;
        }),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ADMIN_USERS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};

export const useToggleAdminRole = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    PostgrestError,
    { userId: string; isAdmin: boolean },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId, isAdmin }) => {
      if (isAdmin) {
        const { error } = await supabase
          .from("user_roles")
          .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });

        if (error) {
          throw error;
        }

        return;
      }

      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", "admin");

      if (error) {
        throw error;
      }
    },
    onMutate: async ({ userId, isAdmin }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).map((record) => {
          const recordId =
            record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";

          return recordId === userId ? { ...record, isAdmin } : record;
        }),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ADMIN_USERS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};
