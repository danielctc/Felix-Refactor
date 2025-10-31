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
  id?: string | null;
};

export interface AdminUserRecord {
  profile: ProfileRow;
  isAdmin: boolean;
}

export type AdminUsersErrorContext = "profiles" | "user_profiles" | "user_roles";

export type AdminUsersError = PostgrestError & {
  context?: AdminUsersErrorContext;
};

const ADMIN_USERS_QUERY_KEY = ["admin-users"] as const;
const DEFAULT_STATUS: ProfileStatus = "pending";

const fetchAdminUsers = async (): Promise<AdminUserRecord[]> => {
  const [profilesResult, userProfilesResult, rolesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("updated_at", { ascending: true }),
    supabase.from("user_profiles").select("user_id, interest_tags, updated_at"),
    supabase.from("user_roles").select("user_id, role"),
  ]);

  if (profilesResult.error) {
    throw Object.assign(profilesResult.error, {
      context: "profiles" as AdminUsersErrorContext,
    });
  }

  if (userProfilesResult.error) {
    throw Object.assign(userProfilesResult.error, {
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

  const userProfilesById = new Map(
    (userProfilesResult.data ?? []).map((userProfile) => [userProfile.user_id, userProfile]),
  );

  const combinedProfiles: AdminUserRecord[] = (profilesResult.data ?? []).map((profile) => {
    const userProfile = userProfilesById.get(profile.id);
    const userId = userProfile?.user_id ?? profile.id ?? "";

    if (userProfile) {
      userProfilesById.delete(userProfile.user_id);
    }

    const mergedProfile: ProfileRow = {
      ...(userProfile ?? {
        user_id: userId,
        interest_tags: [],
        updated_at: profile.updated_at,
      }),
      ...profile,
      id: profile.id,
      user_id: userId,
      interest_tags: userProfile?.interest_tags ?? [],
      updated_at: userProfile?.updated_at ?? profile.updated_at,
      status: (profile.status ?? DEFAULT_STATUS) as ProfileStatus,
    };

    return {
      profile: mergedProfile,
      isAdmin: adminSet.has(userId),
    };
  });

  for (const userProfile of userProfilesById.values()) {
    const userId = userProfile.user_id ?? "";

    combinedProfiles.push({
      profile: {
        ...userProfile,
        id: userId,
        status: DEFAULT_STATUS,
        email: null,
        first_name: null,
        last_name: null,
        company_name: null,
        job_title: null,
        created_at: null,
      },
      isAdmin: adminSet.has(userId),
    });
  }

  return combinedProfiles;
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
      const { data, error } = await supabase
        .from("profiles")
        .update({ status })
        .eq("id", userId)
        .select("id");

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        const { data: upsertedProfile, error: upsertError } = await supabase
          .from("profiles")
          .upsert({ id: userId, status }, { onConflict: "id" })
          .select("id");

        if (upsertError) {
          throw upsertError;
        }

        if (!upsertedProfile || upsertedProfile.length === 0) {
          const missingProfileError = Object.assign(new Error("Profile not found"), {
            message: "Profile not found",
            details: `Failed to create or update profile row for user ${userId}`,
            hint: "Create a profile before updating status.",
            code: "PGRST116",
          });

          throw missingProfileError as PostgrestError;
        }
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
