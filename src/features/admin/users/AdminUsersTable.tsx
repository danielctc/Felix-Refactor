import { useMemo, useState, type FormEvent } from "react";
import { format } from "date-fns";
import { AlertCircle, RefreshCw, Search, UserPlus, X, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { capitalizeName } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ADMIN_AVAILABLE_ROLES,
  useAdminUsers,
  useInviteUser,
  useToggleAdminRole,
  useUpdateProfileStatus,
  useUpdateUserRoles,
  useUpdateUserTenants,
  useUpdateUserTokens,
  useUpdateAdvancedBuilder,
  useResendConfirmationEmail,
  useDeleteUser,
  type AdminUserActivityLog,
  type AdminUserRecord,
  type AdminUsersError,
  type AppRole,
  type ProfileStatus,
} from "./hooks";

import { CreditsManager } from "./CreditsManager";
import { UserActivityDialog } from "./UserActivityDialog";
import { BulkUserOperations } from "./BulkUserOperations";

const STATUS_OPTIONS: ProfileStatus[] = ["pending", "active", "disabled"];
const STATUS_BADGE_VARIANT: Record<ProfileStatus, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "secondary",
  active: "default",
  disabled: "outline",
};
const STATUS_PRIORITY: Record<ProfileStatus, number> = {
  pending: 0,
  active: 1,
  disabled: 2,
};
type StatusFilter = ProfileStatus | "invited" | "all";

const STATUS_FILTER_ITEMS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "disabled", label: "Disabled" },
  { value: "invited", label: "Invited" },
];

const formatDate = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PP");
};

const formatDateTime = (value: string | null) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PPpp");
};

const isMissingTableError = (error: AdminUsersError | null): boolean =>
  Boolean(error?.code === "42P01");

const resolveMissingTableMessage = (error: AdminUsersError | null) => {
  if (!isMissingTableError(error)) return null;

  switch (error?.context) {
    case "user_profiles":
      return (
        <>
          The Supabase project does not currently expose a
          <code className="mx-1 rounded bg-muted px-1">user_profiles</code> table. Ensure the
          latest database migrations have been applied.
        </>
      );
    case "user_roles":
      return (
        <>
          The Supabase project does not currently expose a
          <code className="mx-1 rounded bg-muted px-1">user_roles</code> table. Ensure the
          latest database migrations have been applied.
        </>
      );
    default:
      return (
        <>The Supabase project is missing a required table. Please apply migrations.</>
      );
  }
};

const getDisplayName = (record: AdminUserRecord) => {
  // Try to get name from profile first
  const { first_name, last_name, email: profileEmail } = record.profile;
  const firstName = capitalizeName(first_name);
  const lastName = capitalizeName(last_name);
  const name = [firstName, lastName].filter(Boolean).join(" ").trim();
  if (name.length > 0) {
    return name;
  }

  // Fall back to authUser metadata if available
  if (record.authUser?.user_metadata) {
    const metaFirstName = capitalizeName(record.authUser.user_metadata.first_name);
    const metaLastName = capitalizeName(record.authUser.user_metadata.last_name);
    const metaName = [metaFirstName, metaLastName].filter(Boolean).join(" ").trim();
    if (metaName.length > 0) {
      return metaName;
    }
  }

  // Fall back to email from profile, authUser, or user_id
  return profileEmail ?? record.authUser?.email ?? record.profile.user_id ?? "Unknown user";
};

const getProfileId = (record: AdminUserRecord) =>
  record.profile.user_id ?? record.profile.id ?? "";

interface RoleManagerProps {
  roles: AppRole[];
  onChange: (roles: AppRole[]) => void;
  isUpdating: boolean;
}

const RoleManager = ({ roles, onChange, isUpdating }: RoleManagerProps) => {
  const toggleRole = (role: AppRole, checked: boolean) => {
    const nextRoles = checked
      ? Array.from(new Set([...(roles ?? []), role]))
      : (roles ?? []).filter((current) => current !== role);
    onChange(nextRoles);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {roles?.length ? (
        roles.map((role) => (
          <Badge key={role} variant="secondary" className="capitalize">
            {role.replace(/_/g, " ")}
          </Badge>
        ))
      ) : (
        <Badge variant="outline">member</Badge>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={isUpdating}>
            Manage
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {ADMIN_AVAILABLE_ROLES.map((role) => (
            <DropdownMenuCheckboxItem
              key={role}
              checked={roles?.includes(role) ?? false}
              onCheckedChange={(checked) => toggleRole(role, Boolean(checked))}
            >
              {role.replace(/_/g, " ")}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

interface TenantManagerProps {
  tenants: string[];
  onChange: (tenants: string[]) => void;
  isUpdating: boolean;
  knownTenants: string[];
}

const TenantManager = ({ tenants, onChange, isUpdating, knownTenants }: TenantManagerProps) => {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const handleAddTenant = (value: string) => {
    const normalized = value.trim();
    if (!normalized) return;
    if (tenants.includes(normalized)) {
      setInputValue("");
      return;
    }

    const nextTenants = [...tenants, normalized];
    onChange(nextTenants);
    setInputValue("");
  };

  const handleRemoveTenant = (tenant: string) => {
    const nextTenants = tenants.filter((current) => current !== tenant);
    onChange(nextTenants);
  };

  const availableSuggestions = knownTenants.filter((tenant) => !tenants.includes(tenant));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tenants.length > 0 ? (
        tenants.map((tenant) => (
          <Badge key={tenant} variant="secondary" className="flex items-center gap-1">
            <span>{tenant}</span>
            <button
              type="button"
              onClick={() => handleRemoveTenant(tenant)}
              disabled={isUpdating}
              className="-mr-1 ml-1 rounded p-0.5 text-muted-foreground transition hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={`Remove tenant ${tenant}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" disabled={isUpdating}>
            Assign
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 space-y-3">
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              handleAddTenant(inputValue);
            }}
          >
            <Input
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder="Add tenant ID"
              autoFocus
            />
            <Button type="submit" size="sm" disabled={inputValue.trim().length === 0}>
              Add
            </Button>
          </form>
          {availableSuggestions.length > 0 ? (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase text-muted-foreground">Recent tenants</p>
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.map((tenant) => (
                  <Button
                    key={tenant}
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => handleAddTenant(tenant)}
                  >
                    {tenant}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  );
};


interface InviteFormValues {
  email: string;
  roles: AppRole[];
  tenants: string[];
}

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: InviteFormValues) => Promise<void>;
  isLoading: boolean;
  knownTenants: string[];
}

const InviteUserDialog = ({ open, onOpenChange, onSubmit, isLoading, knownTenants }: InviteUserDialogProps) => {
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [tenants, setTenants] = useState<string[]>([]);
  const [tenantInput, setTenantInput] = useState("");

  const toggleRole = (role: AppRole) => {
    setRoles((current) => {
      if (current.includes(role)) {
        return current.filter((item) => item !== role);
      }
      return [...current, role];
    });
  };

  const handleAddTenant = (value: string) => {
    const normalized = value.trim();
    if (!normalized) return;
    setTenants((current) => {
      if (current.includes(normalized)) {
        return current;
      }
      return [...current, normalized];
    });
    setTenantInput("");
  };

  const handleRemoveTenant = (tenant: string) => {
    setTenants((current) => current.filter((item) => item !== tenant));
  };

  const availableSuggestions = knownTenants.filter((tenant) => !tenants.includes(tenant));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await onSubmit({
        email,
        roles,
        tenants,
      });
      setEmail("");
      setRoles([]);
      setTenants([]);
      setTenantInput("");
      onOpenChange(false);
    } catch (error) {
      // Errors are surfaced via toast in the parent component.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Send magic link invitation</DialogTitle>
            <DialogDescription>
              Email a one-time sign-in link and optionally pre-assign the user's roles and tenant access.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email address</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Assign roles</Label>
            <div className="flex flex-wrap gap-2">
              {ADMIN_AVAILABLE_ROLES.map((role) => {
                const isActive = roles.includes(role);
                return (
                  <Button
                    key={role}
                    type="button"
                    size="sm"
                    variant={isActive ? "default" : "outline"}
                    onClick={() => toggleRole(role)}
                  >
                    {role.replace(/_/g, " ")}
                  </Button>
                );
              })}
            </div>
            {roles.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No additional roles selected. The user will default to member access.
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Tenant IDs</Label>
            <div className="flex flex-wrap items-center gap-2">
              {tenants.length > 0 ? (
                tenants.map((tenant) => (
                  <Badge key={tenant} variant="secondary" className="flex items-center gap-1">
                    <span>{tenant}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTenant(tenant)}
                      className="-mr-1 ml-1 rounded p-0.5 text-muted-foreground transition hover:bg-background hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">No tenants selected</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={tenantInput}
                onChange={(event) => setTenantInput(event.target.value)}
                placeholder="Tenant ID"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => handleAddTenant(tenantInput)}
                disabled={tenantInput.trim().length === 0}
              >
                Add
              </Button>
            </div>
            {availableSuggestions.length > 0 ? (
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase text-muted-foreground">Recent tenants</p>
                <div className="flex flex-wrap gap-1.5">
                  {availableSuggestions.map((tenant) => (
                    <Button
                      key={tenant}
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleAddTenant(tenant)}
                    >
                      {tenant}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || email.trim().length === 0}>
              {isLoading ? "Sending..." : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const AdminUsersTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } = useAdminUsers();
  const updateStatus = useUpdateProfileStatus();
  const toggleAdmin = useToggleAdminRole();
  const updateRoles = useUpdateUserRoles();
  const updateTenants = useUpdateUserTenants();
  const inviteUser = useInviteUser();
  const updateTokens = useUpdateUserTokens();
  const updateAdvancedBuilder = useUpdateAdvancedBuilder();
  const resendConfirmation = useResendConfirmationEmail();
  const deleteUser = useDeleteUser();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState<AppRole | "all">("all");
  const [tenantFilter, setTenantFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<{ userId: string; name: string } | null>(null);

  const knownTenants = useMemo(() => {
    const tenantSet = new Set<string>();
    for (const record of data ?? []) {
      for (const tenant of record.tenants ?? []) {
        if (tenant) {
          tenantSet.add(tenant);
        }
      }
    }
    return Array.from(tenantSet).sort();
  }, [data]);

  const stats = useMemo(() => {
    const base: Record<ProfileStatus | "admins" | "total" | "invited", number> = {
      pending: 0,
      active: 0,
      disabled: 0,
      admins: 0,
      total: 0,
      invited: 0,
    };

    for (const record of data ?? []) {
      const status = record.profile.status as ProfileStatus;
      base[status] = (base[status] ?? 0) + 1;
      base.total += 1;
      if (record.isAdmin) {
        base.admins += 1;
      }
      if (record.pendingInvite) {
        base.invited += 1;
      }
    }

    return base;
  }, [data]);

  const sortedUsers = useMemo(() => {
    if (!data) return [] as AdminUserRecord[];

    return [...data].sort((a, b) => {
      if (a.pendingInvite !== b.pendingInvite) {
        return a.pendingInvite ? -1 : 1;
      }

      const aStatus = a.profile.status as ProfileStatus;
      const bStatus = b.profile.status as ProfileStatus;
      const statusComparison =
        (STATUS_PRIORITY[aStatus] ?? Number.MAX_SAFE_INTEGER) -
        (STATUS_PRIORITY[bStatus] ?? Number.MAX_SAFE_INTEGER);

      if (statusComparison !== 0) {
        return statusComparison;
      }

      const aDate = new Date(a.profile.created_at ?? 0).getTime();
      const bDate = new Date(b.profile.created_at ?? 0).getTime();

      return bDate - aDate;
    });
  }, [data]);

  const filteredUsers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return sortedUsers.filter((record) => {
      const status = record.profile.status as ProfileStatus;
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "invited"
            ? record.pendingInvite
            : status === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      const matchesRole =
        roleFilter === "all" ? true : record.roles.includes(roleFilter);

      if (!matchesRole) {
        return false;
      }

      const matchesTenant =
        tenantFilter === "all" ? true : record.tenants.includes(tenantFilter);

      if (!matchesTenant) {
        return false;
      }

      if (search.length === 0) {
        return true;
      }

      const displayName = getDisplayName(record).toLowerCase();
      const email = (record.profile.email ?? "").toLowerCase();
      const tenantMatch = record.tenants.some((tenant) => tenant.toLowerCase().includes(search));
      const roleMatch = record.roles.some((role) => role.toLowerCase().includes(search));

      return (
        displayName.includes(search) ||
        email.includes(search) ||
        tenantMatch ||
        roleMatch
      );
    });
  }, [sortedUsers, statusFilter, roleFilter, tenantFilter, searchTerm]);

  const handleStatusChange = async (
    userId: string,
    nextStatus: ProfileStatus,
    currentStatus: ProfileStatus,
  ) => {
    if (nextStatus === currentStatus) return;

    try {
      await updateStatus.mutateAsync({ userId, status: nextStatus });

      const message =
        nextStatus === "active"
          ? "User approved"
          : nextStatus === "disabled"
            ? "User disabled"
            : "User status updated";

      toast.success(message);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update status";
      toast.error(message);
    }
  };

  const handleAdminToggle = async (userId: string, isAdmin: boolean) => {
    try {
      await toggleAdmin.mutateAsync({ userId, isAdmin });
      toast.success(isAdmin ? "Granted admin access" : "Removed admin access");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update admin access";
      toast.error(message);
    }
  };

  const handleRolesChange = async (userId: string, roles: AppRole[]) => {
    try {
      await updateRoles.mutateAsync({ userId, roles });
      toast.success("Roles updated");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update roles";
      toast.error(message);
    }
  };

  const handleTenantsChange = async (userId: string, tenants: string[]) => {
    try {
      await updateTenants.mutateAsync({ userId, tenants });
      toast.success("Tenant assignments updated");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update tenant assignments";
      toast.error(message);
    }
  };

  const handleTokensChange = async (userId: string, tokens: number) => {
    try {
      await updateTokens.mutateAsync({ userId, tokensRemaining: tokens });
      toast.success("Credits updated");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update credits";
      toast.error(message);
    }
  };

  const handleAdvancedBuilderToggle = async (userId: string, enabled: boolean) => {
    try {
      await updateAdvancedBuilder.mutateAsync({ userId, enabled });
      toast.success(enabled ? "Advanced builder enabled" : "Advanced builder disabled");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update advanced builder access";
      toast.error(message);
    }
  };

  const handleInviteSubmit = async (values: InviteFormValues) => {
    try {
      await inviteUser.mutateAsync(values);
      toast.success(`Invitation sent to ${values.email}`);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to send invitation";
      toast.error(message);
      throw mutationError;
    }
  };

  const handleResendConfirmation = async (email: string) => {
    try {
      await resendConfirmation.mutateAsync({ email });
      toast.success(`Confirmation email resent to ${email}`);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to resend confirmation email";
      toast.error(message);
    }
  };

  const handleBulkApprove = async (userIds: string[]) => {
    const promises = userIds.map((userId) =>
      updateStatus.mutateAsync({ userId, status: "active" })
    );
    await Promise.all(promises);
  };

  const handleBulkUpload = async (userData: Array<{ email: string; company_name?: string; job_title?: string }>) => {
    const promises = userData.map((user) =>
      inviteUser.mutateAsync({
        email: user.email,
        roles: [],
        tenants: [],
      })
    );
    await Promise.all(promises);
  };

  const handleDeleteClick = (userId: string, name: string) => {
    setUserToDelete({ userId, name });
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;

    try {
      await deleteUser.mutateAsync({ userId: userToDelete.userId });
      toast.success(`User ${userToDelete.name} has been deleted`);
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to delete user";
      toast.error(message);
    }
  };

  if (isError) {
    const missingTableMessage = resolveMissingTableMessage(error ?? null);

    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Failed to load users</AlertTitle>
        <AlertDescription>
          {missingTableMessage ?? error?.message ?? "An unexpected error occurred."}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>User management</CardTitle>
          <CardDescription>
            Approve pending accounts, manage tenant access, send invitations, and review audit activity.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <BulkUserOperations
            users={filteredUsers}
            onBulkApprove={handleBulkApprove}
            onBulkUpload={handleBulkUpload}
          />
          <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Invite user
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-5">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Pending approval</div>
            <div className="text-2xl font-semibold">{stats.pending}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Active</div>
            <div className="text-2xl font-semibold">{stats.active}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Disabled</div>
            <div className="text-2xl font-semibold">{stats.disabled}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Admins</div>
            <div className="text-2xl font-semibold">{stats.admins}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Pending invites</div>
            <div className="text-2xl font-semibold">{stats.invited}</div>
          </div>
        </div>

        <Separator />

        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="user-search" className="text-xs font-medium uppercase text-muted-foreground">
              Search
            </Label>
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="user-search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Name, email, role, or tenant"
                className="pl-8"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase text-muted-foreground">Status</Label>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase text-muted-foreground">Role</Label>
            <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as AppRole | "all") }>
              <SelectTrigger>
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {ADMIN_AVAILABLE_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase text-muted-foreground">Tenant</Label>
            <Select value={tenantFilter} onValueChange={(value) => setTenantFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tenant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tenants</SelectItem>
                {knownTenants.map((tenant) => (
                  <SelectItem key={tenant} value={tenant}>
                    {tenant}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No users matched the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Tenants</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Advanced Builder</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((record) => {
                  const currentStatus = record.profile.status as ProfileStatus;
                  const displayName = getDisplayName(record);
                  const isStatusUpdating =
                    updateStatus.isPending &&
                    updateStatus.variables?.userId === getProfileId(record);
                  const isAdminUpdating =
                    toggleAdmin.isPending &&
                    toggleAdmin.variables?.userId === getProfileId(record);
                  const isRolesUpdating =
                    updateRoles.isPending &&
                    updateRoles.variables?.userId === getProfileId(record);
                  const isTenantsUpdating =
                    updateTenants.isPending &&
                    updateTenants.variables?.userId === getProfileId(record);
                  const isAdvancedBuilderUpdating =
                    updateAdvancedBuilder.isPending &&
                    updateAdvancedBuilder.variables?.userId === getProfileId(record);

                  return (
                    <TableRow key={getProfileId(record)}>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className="font-medium leading-tight">{displayName}</span>
                            <div className="text-sm text-muted-foreground">
                              {record.profile.email ?? record.authUser?.email ?? "—"}
                            </div>
                          </div>
                          {record.pendingInvite || !record.authUser?.email_confirmed_at ? (
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex items-center text-xs text-muted-foreground">
                                <Badge variant="outline" className="mr-2 border-dashed">
                                  {record.pendingInvite ? "invited" : "unconfirmed"}
                                </Badge>
                                {record.invitedAt && `Sent ${formatDateTime(record.invitedAt)}`}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-fit text-xs"
                                onClick={() => handleResendConfirmation(record.profile.email ?? record.authUser?.email ?? "")}
                                disabled={resendConfirmation.isPending || !record.profile.email && !record.authUser?.email}
                              >
                                <Mail className="mr-1 h-3 w-3" />
                                Resend confirmation
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {record.profile.company_name || "—"}
                          </span>
                          {record.profile.job_title && (
                            <span className="text-sm text-muted-foreground">
                              {record.profile.job_title}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={STATUS_BADGE_VARIANT[currentStatus]}>
                              {currentStatus}
                            </Badge>
                            <Select
                              value={currentStatus}
                              onValueChange={(value) =>
                                handleStatusChange(
                                  getProfileId(record),
                                  value as ProfileStatus,
                                  currentStatus,
                                )
                              }
                              disabled={isStatusUpdating}
                            >
                              <SelectTrigger className="h-8 w-36">
                                <SelectValue placeholder="Update status" />
                              </SelectTrigger>
                              <SelectContent>
                                {STATUS_OPTIONS.map((option) => (
                                  <SelectItem key={option} value={option}>
                                    {option}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {record.lastSignInAt ? (
                            <span className="text-xs text-muted-foreground">
                              Last activity {formatDateTime(record.lastSignInAt)}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleManager
                          roles={record.roles}
                          onChange={(roles) => handleRolesChange(getProfileId(record), roles)}
                          isUpdating={isRolesUpdating}
                        />
                      </TableCell>
                      <TableCell>
                        <TenantManager
                          tenants={record.tenants}
                          onChange={(tenants) => handleTenantsChange(getProfileId(record), tenants)}
                          isUpdating={isTenantsUpdating}
                          knownTenants={knownTenants}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={record.isAdmin}
                            onCheckedChange={(checked) =>
                              handleAdminToggle(getProfileId(record), checked)
                            }
                            disabled={isAdminUpdating}
                            aria-label="Toggle admin access"
                          />
                          <span className="text-sm text-muted-foreground">
                            {record.isAdmin ? "Admin" : "Member"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={record.profile.advanced_builder_enabled ?? false}
                            onCheckedChange={(checked) =>
                              handleAdvancedBuilderToggle(getProfileId(record), checked)
                            }
                            disabled={isAdvancedBuilderUpdating}
                            aria-label="Toggle advanced builder access"
                          />
                          <span className="text-sm text-muted-foreground">
                            {record.profile.advanced_builder_enabled ? "Enabled" : "Disabled"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <CreditsManager
                          userId={getProfileId(record)}
                          userName={displayName}
                          currentCredits={record.tokensRemaining}
                          onUpdate={handleTokensChange}
                          isUpdating={updateTokens.isPending && updateTokens.variables?.userId === getProfileId(record)}
                        />
                      </TableCell>
                      <TableCell>
                        <UserActivityDialog
                          logs={record.activity}
                          userName={displayName}
                          userEmail={record.profile.email ?? record.authUser?.email}
                        />
                      </TableCell>
                      <TableCell>{formatDate(record.profile.created_at)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClick(getProfileId(record), displayName)}
                          disabled={deleteUser.isPending}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <InviteUserDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSubmit={handleInviteSubmit}
        isLoading={inviteUser.isPending}
        knownTenants={knownTenants}
      />
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete user account</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete {userToDelete?.name}? This action cannot be undone and will remove all associated data including profiles, roles, tokens, and activity logs.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteUser.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteUser.isPending}
            >
              {deleteUser.isPending ? "Deleting..." : "Delete user"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
