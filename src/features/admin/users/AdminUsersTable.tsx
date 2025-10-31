import { useMemo } from "react";
import { format } from "date-fns";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminUsers,
  useToggleAdminRole,
  useUpdateProfileStatus,
  type AdminUserRecord,
  type AdminUsersError,
  type ProfileStatus,
} from "./hooks";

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

const formatDate = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PP");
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
  const { first_name, last_name } = record.profile;
  const name = [first_name, last_name].filter(Boolean).join(" ").trim();
  if (name.length > 0) {
    return name;
  }

  return record.profile.email ?? record.profile.user_id ?? "Unknown user";
};

const getProfileId = (record: AdminUserRecord) =>
  record.profile.user_id ?? record.profile.id ?? "";

export const AdminUsersTable = () => {
  const { data, isLoading, isError, error, refetch, isRefetching } = useAdminUsers();
  const updateStatus = useUpdateProfileStatus();
  const toggleAdmin = useToggleAdminRole();

  const stats = useMemo(() => {
    const base: Record<ProfileStatus | "admins" | "total", number> = {
      pending: 0,
      active: 0,
      disabled: 0,
      admins: 0,
      total: 0,
    };

    for (const record of data ?? []) {
      const status = record.profile.status as ProfileStatus;
      base[status] = (base[status] ?? 0) + 1;
      base.total += 1;
      if (record.isAdmin) {
        base.admins += 1;
      }
    }

    return base;
  }, [data]);

  const sortedUsers = useMemo(() => {
    if (!data) return [] as AdminUserRecord[];

    return [...data].sort((a, b) => {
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
          <CardTitle>User approvals</CardTitle>
          <CardDescription>
            Approve pending accounts, toggle admin access, and monitor registration status.
          </CardDescription>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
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
        </div>

        <Separator />

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : sortedUsers.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No users found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedUsers.map((record) => {
                  const currentStatus = record.profile.status as ProfileStatus;
                  const displayName = getDisplayName(record);
                  const isStatusUpdating =
                    updateStatus.isPending &&
                    updateStatus.variables?.userId === getProfileId(record);
                  const isAdminUpdating =
                    toggleAdmin.isPending &&
                    toggleAdmin.variables?.userId === getProfileId(record);

                  return (
                    <TableRow key={getProfileId(record)}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium leading-tight">{displayName}</span>
                          <span className="text-sm text-muted-foreground">
                            {record.profile.email}
                          </span>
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
                          {currentStatus === "pending" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                handleStatusChange(
                                  getProfileId(record),
                                  "active",
                                  currentStatus,
                                )
                              }
                              disabled={isStatusUpdating}
                            >
                              Approve
                            </Button>
                          )}
                          {currentStatus === "disabled" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleStatusChange(
                                  getProfileId(record),
                                  "active",
                                  currentStatus,
                                )
                              }
                              disabled={isStatusUpdating}
                            >
                              Activate
                            </Button>
                          )}
                        </div>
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
                      <TableCell>{formatDate(record.profile.created_at)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
