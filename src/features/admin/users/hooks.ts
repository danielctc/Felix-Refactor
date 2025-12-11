import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminUserAttributes,
  PostgrestError,
  User,
} from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  Constants,
  type Enums,
  type Tables,
  type TablesUpdate,
} from "@/integrations/supabase/types";

type UserProfilesRow = Tables<"user_profiles">;
export type ProfileStatus = Enums<"profile_status">;
export type AppRole = Enums<"app_role">;

export interface AdminUserActivityLog {
  id: string;
  event: string;
  createdAt: string | null;
  route?: string | null;
  meta?: Record<string, unknown> | null;
}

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
  roles: AppRole[];
  tenants: string[];
  invitedAt?: string | null;
  lastSignInAt?: string | null;
  pendingInvite: boolean;
  activity: AdminUserActivityLog[];
  authUser?: User | null;
  tokensRemaining?: number | null;
}

export type AdminUsersErrorContext =
  | "profiles"
  | "user_profiles"
  | "user_roles"
  | "analytics_event";

export type AdminUsersError = PostgrestError & {
  context?: AdminUsersErrorContext;
};

const ADMIN_USERS_QUERY_KEY = ["admin-users"] as const;
const DEFAULT_STATUS: ProfileStatus = "pending";
const DEFAULT_ROLES: AppRole[] = [];

const createUserProfileDefaults = (
  profile: Partial<UserProfilesRow> & { user_id: string },
): UserProfilesRow => ({
  id: profile.id ?? "",
  user_id: profile.user_id,
  email: profile.email ?? null,
  company_name: profile.company_name ?? null,
  job_title: profile.job_title ?? null,
  status: profile.status ?? "active",
  email_preferences: profile.email_preferences ?? {},
  interest_tags: profile.interest_tags ?? [],
  search_credits: profile.search_credits ?? 0,
  search_credits_refresh_at:
    profile.search_credits_refresh_at ?? new Date().toISOString(),
  advanced_builder_enabled: profile.advanced_builder_enabled ?? false,
  is_premium: profile.is_premium ?? false,
  premium_expires_at: profile.premium_expires_at ?? null,
  user_type: profile.user_type ?? "end_user",
  subscription_tier: profile.subscription_tier ?? "free",
  created_at: profile.created_at ?? new Date().toISOString(),
  updated_at: profile.updated_at ?? new Date().toISOString(),
});

const AVAILABLE_ROLES = Constants.public.Enums.app_role as readonly AppRole[];
export const ADMIN_AVAILABLE_ROLES = AVAILABLE_ROLES;

const extractTenantList = (user: User | null | undefined): string[] => {
  if (!user) return [];

  const tenantIds = new Set<string>();

  const addTenantValue = (value: unknown) => {
    if (typeof value === "string" && value.trim().length > 0) {
      tenantIds.add(value.trim());
      return;
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === "string" && entry.trim().length > 0) {
          tenantIds.add(entry.trim());
        }
      }
    }
  };

  const record = user as unknown as Record<string, unknown>;
  addTenantValue(record["tenant_id"]);
  addTenantValue(record["tenants"]);
  addTenantValue(user.app_metadata?.tenant_id);
  addTenantValue((user.app_metadata as Record<string, unknown> | undefined)?.tenants);
  addTenantValue(user.user_metadata?.tenant_id);
  addTenantValue((user.user_metadata as Record<string, unknown> | undefined)?.tenants);

  return Array.from(tenantIds);
};

const fetchAdminUsers = async (): Promise<AdminUserRecord[]> => {
  // Fetch auth users via edge function (requires service role)
  const authUsersPromise = supabase.functions
    .invoke("admin-users", {})
    .then((result) => {
      if (result.error) throw result.error;
      return { data: result.data?.users ?? [], error: null };
    })
    .catch((error) => ({ data: null, error }));

  const [
    profilesResult,
    userProfilesResult,
    rolesResult,
    activityResult,
    authUsersResult,
    tokensResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("updated_at", { ascending: true }),
    supabase
      .from("user_profiles")
      .select(
        "user_id, status, interest_tags, updated_at, email_preferences, search_credits, search_credits_refresh_at, advanced_builder_enabled, email, company_name, job_title, subscription_tier",
      ),
    supabase.from("user_roles").select("user_id, role"),
    supabase
      .from("analytics_event")
      .select("id, user_id, event, route, created_at, meta")
      .order("created_at", { ascending: false })
      .limit(500),
    authUsersPromise,
    supabase.from("user_tokens").select("user_id, tokens_remaining"),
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

  if (activityResult.error) {
    throw Object.assign(activityResult.error, {
      context: "analytics_event" as AdminUsersErrorContext,
    });
  }

  if (authUsersResult.error) {
    throw authUsersResult.error;
  }

  const rolesByUser = new Map<string, AppRole[]>();
  for (const entry of rolesResult.data ?? []) {
    const role = entry.role as AppRole;
    if (!rolesByUser.has(entry.user_id)) {
      rolesByUser.set(entry.user_id, []);
    }
    rolesByUser.get(entry.user_id)?.push(role);
  }

  const adminSet = new Set(
    (rolesResult.data ?? [])
      .filter((role) => role.role === "admin" || role.role === "superadmin")
      .map((role) => role.user_id),
  );

  const activityByUser = new Map<string, AdminUserActivityLog[]>();
  for (const log of activityResult.data ?? []) {
    if (!activityByUser.has(log.user_id)) {
      activityByUser.set(log.user_id, []);
    }
    activityByUser.get(log.user_id)?.push({
      id: log.id,
      event: log.event,
      createdAt: log.created_at,
      route: log.route,
      meta: log.meta as Record<string, unknown> | null,
    });
  }

  const authUsersById = new Map<string, User>();
  for (const user of authUsersResult.data ?? []) {
    authUsersById.set(user.id, user);
  }

  const tokensByUser = new Map<string, number>();
  for (const token of tokensResult.data ?? []) {
    tokensByUser.set(token.user_id, token.tokens_remaining);
  }

  const userProfilesById = new Map(
    (userProfilesResult.data ?? []).map((userProfile) => [
      userProfile.user_id,
      createUserProfileDefaults({ ...userProfile, user_id: userProfile.user_id }),
    ]),
  );

  const combinedProfiles: AdminUserRecord[] = (profilesResult.data ?? []).map((profile) => {
    const userProfile = userProfilesById.get(profile.id);
    const userId = userProfile?.user_id ?? profile.id ?? "";
    const authUser = authUsersById.get(userId) ?? null;

    if (userProfile) {
      userProfilesById.delete(userProfile.user_id);
    }

    const baseProfile = userProfile
      ? createUserProfileDefaults(userProfile)
      : createUserProfileDefaults({
          user_id: userId,
          updated_at: profile.updated_at,
        });

    const mergedProfile: ProfileRow = {
      ...baseProfile,
      ...profile,
      id: profile.id,
      user_id: userId,
      interest_tags: baseProfile.interest_tags ?? [],
      email_preferences: baseProfile.email_preferences ?? {},
      search_credits: baseProfile.search_credits ?? 0,
      search_credits_refresh_at:
        baseProfile.search_credits_refresh_at ?? new Date().toISOString(),
      updated_at: baseProfile.updated_at ?? profile.updated_at,
      status: baseProfile.status as ProfileStatus,
    };

    const roles = rolesByUser.get(userId) ?? DEFAULT_ROLES;
    const tenants = extractTenantList(authUser);
    const invitedAt = authUser?.invited_at ?? null;
    const pendingInvite = Boolean(invitedAt && !authUser?.email_confirmed_at);

    return {
      profile: mergedProfile,
      isAdmin: adminSet.has(userId),
      roles,
      tenants,
      invitedAt,
      lastSignInAt: authUser?.last_sign_in_at ?? null,
      pendingInvite,
      activity: activityByUser.get(userId) ?? [],
      authUser,
      tokensRemaining: tokensByUser.get(userId) ?? null,
    };
  });

  for (const userProfile of userProfilesById.values()) {
    const userId = userProfile.user_id ?? "";
    const authUser = authUsersById.get(userId) ?? null;

    const normalizedProfile = createUserProfileDefaults({
      ...userProfile,
      user_id: userId,
    });

    combinedProfiles.push({
      profile: {
        ...normalizedProfile,
        id: userId,
        status: normalizedProfile.status as ProfileStatus,
        email: userProfile.email ?? null,
        first_name: null,
        last_name: null,
        company_name: userProfile.company_name ?? null,
        job_title: userProfile.job_title ?? null,
        created_at: null,
      },
      isAdmin: adminSet.has(userId),
      roles: rolesByUser.get(userId) ?? DEFAULT_ROLES,
      tenants: extractTenantList(authUser),
      invitedAt: authUser?.invited_at ?? null,
      lastSignInAt: authUser?.last_sign_in_at ?? null,
      pendingInvite: Boolean(authUser?.invited_at && !authUser?.email_confirmed_at),
      activity: activityByUser.get(userId) ?? [],
      authUser,
    });
  }

  for (const authUser of authUsersById.values()) {
    if (combinedProfiles.some((record) => record.profile.id === authUser.id)) {
      continue;
    }

    const tenants = extractTenantList(authUser);
    const invitedAt = authUser.invited_at ?? null;
    const pendingInvite = Boolean(invitedAt && !authUser.email_confirmed_at);

    const baseProfile = createUserProfileDefaults({
      user_id: authUser.id,
      interest_tags: [],
      updated_at: authUser.updated_at ?? new Date().toISOString(),
    });

    combinedProfiles.push({
      profile: {
        ...baseProfile,
        id: authUser.id,
        email: authUser.email ?? null,
        status: DEFAULT_STATUS,
        first_name: (authUser.user_metadata as Record<string, unknown> | undefined)?.first_name as
          | string
          | null
          | undefined,
        last_name: (authUser.user_metadata as Record<string, unknown> | undefined)?.last_name as
          | string
          | null
          | undefined,
        company_name: null,
        job_title: null,
        created_at: authUser.created_at ?? null,
      },
      isAdmin: rolesByUser.get(authUser.id)?.includes("admin") ?? false,
      roles: rolesByUser.get(authUser.id) ?? DEFAULT_ROLES,
      tenants,
      invitedAt,
      lastSignInAt: authUser.last_sign_in_at ?? null,
      pendingInvite,
      activity: activityByUser.get(authUser.id) ?? [],
      authUser,
    });
  }

  return combinedProfiles;
};

export const useAdminUsers = () =>
  useQuery<AdminUserRecord[], AdminUsersError>({
    queryKey: ADMIN_USERS_QUERY_KEY,
    queryFn: fetchAdminUsers,
    staleTime: 0, // Always fetch fresh data for admin users
    refetchOnWindowFocus: true,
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
      // Get user's email and name before updating for approval email
      const { data: profileData } = await supabase
        .from("user_profiles")
        .select("email, company_name")
        .eq("user_id", userId)
        .single();
      
      const { data: authProfileData } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single();
      // Always use upsert to handle both new and existing profiles
      const { data: upsertedProfile, error: upsertError } = await supabase
        .from("user_profiles")
        .upsert(
          { 
            user_id: userId, 
            status,
            updated_at: new Date().toISOString()
          }, 
          { onConflict: "user_id" }
        )
        .select("user_id, status")
        .single();

      if (upsertError) {
        throw upsertError;
      }

      if (!upsertedProfile) {
        const missingProfileError = Object.assign(new Error("Profile not found"), {
          message: "Profile not found",
          details: `Failed to create or update user profile for user ${userId}`,
          hint: "Create a user profile before updating status.",
          code: "PGRST116",
        });

        throw missingProfileError as PostgrestError;
      }

      // Send approval email if status is being set to 'active'
      if (status === 'active' && profileData?.email) {
        const firstName = authProfileData?.first_name || '';
        const lastName = authProfileData?.last_name || '';
        const name = `${firstName} ${lastName}`.trim() || profileData.company_name || profileData.email;

        try {
          const { error: emailError } = await supabase.functions.invoke('send-approval-email', {
            body: { email: profileData.email, name }
          });

          if (emailError) {
            console.error('Failed to send approval email:', emailError);
            // Don't throw - we don't want email failure to block the status update
          }
        } catch (emailError) {
          console.error('Failed to send approval email:', emailError);
          // Don't throw - we don't want email failure to block the status update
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
    onSuccess: () => {
      // Force refetch instead of just invalidating to ensure fresh data
      queryClient.refetchQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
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

          if (recordId !== userId) {
            return record;
          }

          const nextRoles = isAdmin
            ? Array.from(new Set([...(record.roles ?? []), "admin" as AppRole]))
            : (record.roles ?? []).filter((role) => role !== "admin");

          return {
            ...record,
            isAdmin,
            roles: nextRoles,
          };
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

export const useUpdateUserRoles = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    PostgrestError,
    { userId: string; roles: AppRole[] },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId, roles }) => {
      const normalizedRoles = Array.from(new Set(roles));

      const { error: deleteError } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId);

      if (deleteError) {
        throw deleteError;
      }

      if (normalizedRoles.length === 0) {
        return;
      }

      const { error: insertError } = await supabase.from("user_roles").insert(
        normalizedRoles.map((role) => ({ user_id: userId, role })),
      );

      if (insertError) {
        throw insertError;
      }
    },
    onMutate: async ({ userId, roles }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).map((record) => {
          const recordId =
            record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";

          if (recordId !== userId) {
            return record;
          }

          const normalizedRoles = Array.from(new Set(roles));

          return {
            ...record,
            roles: normalizedRoles,
            isAdmin: normalizedRoles.includes("admin"),
          };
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

export const useUpdateUserTenants = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { userId: string; tenants: string[] },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId, tenants }) => {
      const normalizedTenants = Array.from(
        new Set(
          tenants
            .map((tenant) => tenant.trim())
            .filter((tenant) => tenant.length > 0),
        ),
      );

      const primaryTenant = normalizedTenants[0] ?? null;

      const attributes: AdminUserAttributes = {
        app_metadata: {
          ...((primaryTenant ? { tenant_id: primaryTenant } : { tenant_id: null }) as Record<
            string,
            unknown
          >),
          tenants: normalizedTenants,
        },
        user_metadata: {
          ...((primaryTenant ? { tenant_id: primaryTenant } : { tenant_id: null }) as Record<
            string,
            unknown
          >),
          tenants: normalizedTenants,
        },
      };

      const { error } = await supabase.auth.admin.updateUserById(userId, attributes);

      if (error) {
        throw error;
      }
    },
    onMutate: async ({ userId, tenants }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      const normalizedTenants = Array.from(
        new Set(
          tenants
            .map((tenant) => tenant.trim())
            .filter((tenant) => tenant.length > 0),
        ),
      );

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).map((record) => {
          const recordId =
            record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";

          return recordId === userId ? { ...record, tenants: normalizedTenants } : record;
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

interface InviteUserVariables {
  email: string;
  roles?: AppRole[];
  tenants?: string[];
}

export const useInviteUser = () => {
  const queryClient = useQueryClient();

  return useMutation<User | null, Error, InviteUserVariables>({
    mutationFn: async ({ email, roles, tenants }) => {
      const normalizedEmail = email.trim();

      if (normalizedEmail.length === 0) {
        throw new Error("Email address is required");
      }

      const normalizedRoles = Array.from(new Set(roles ?? []));
      const normalizedTenants = Array.from(
        new Set(
          (tenants ?? [])
            .map((tenant) => tenant.trim())
            .filter((tenant) => tenant.length > 0),
        ),
      );

      const primaryTenant = normalizedTenants[0] ?? null;

      const { data, error } = await supabase.auth.admin.inviteUserByEmail(normalizedEmail, {
        data: {
          tenants: normalizedTenants,
          tenant_id: primaryTenant,
          roles: normalizedRoles,
        },
      });

      if (error) {
        throw error;
      }

      const invitedUser = data.user ?? null;

      if (invitedUser?.id) {
        const { error: metadataError } = await supabase.auth.admin.updateUserById(invitedUser.id, {
          app_metadata: {
            tenants: normalizedTenants,
            tenant_id: primaryTenant,
            roles: normalizedRoles,
          },
        });

        if (metadataError) {
          console.warn(
            "Failed to update invited user's app metadata",
            metadataError,
          );
        }
      }

      if (invitedUser?.id && normalizedRoles.length > 0) {
        await supabase.from("user_roles").upsert(
          normalizedRoles.map((role) => ({ user_id: invitedUser.id, role })),
          { onConflict: "user_id,role" },
        );
      }

      if (invitedUser?.id) {
        await supabase
          .from("profiles")
          .upsert(
            {
              id: invitedUser.id,
              email: normalizedEmail,
              status: DEFAULT_STATUS,
            },
            { onConflict: "id" },
          );
      }

      return invitedUser;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};

export const useUpdateUserTokens = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, tokensRemaining }: { userId: string; tokensRemaining: number }) => {
      const { error } = await supabase
        .from("user_tokens")
        .update({ 
          tokens_remaining: tokensRemaining,
          updated_at: new Date().toISOString() 
        })
        .eq("user_id", userId);

      if (error) throw error;
      return { userId, tokensRemaining };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};

export const useUpdateAdvancedBuilder = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    PostgrestError,
    { userId: string; enabled: boolean },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId, enabled }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ advanced_builder_enabled: enabled })
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
    },
    onMutate: async ({ userId, enabled }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).map((record) => {
          const recordId = record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";
          if (recordId !== userId) {
            return record;
          }
          return {
            ...record,
            profile: {
              ...record.profile,
              advanced_builder_enabled: enabled,
            },
          };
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

export const useResendConfirmationEmail = () => {
  return useMutation<void, Error, { email: string }>({
    mutationFn: async ({ email }) => {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
      });

      if (error) {
        throw error;
      }
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { userId: string },
    { previous?: AdminUserRecord[] }
  >({
    mutationFn: async ({ userId }) => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
      const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/admin-users`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${session.access_token}`,
          "apikey": supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete user");
      }

      const data = await response.json();
      
      if (data?.error) {
        throw new Error(data.error);
      }
    },
    onMutate: async ({ userId }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

      const previous = queryClient.getQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY);

      queryClient.setQueryData<AdminUserRecord[]>(ADMIN_USERS_QUERY_KEY, (current) =>
        (current ?? []).filter((record) => {
          const recordId =
            record.profile.user_id ?? (record.profile as { id?: string | null }).id ?? "";
          return recordId !== userId;
        }),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ADMIN_USERS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};

export const useUpdateSubscriptionTier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, tier }: { userId: string; tier: 'free' | 'pro' | 'enterprise' }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ 
          subscription_tier: tier,
          updated_at: new Date().toISOString() 
        })
        .eq("user_id", userId);

      if (error) throw error;
      return { userId, tier };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};
