import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables } from "@/integrations/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const statusLabel: Record<Enums<"profile_status">, string> = {
  pending: "Pending",
  active: "Active",
  disabled: "Disabled",
};

const statusBadgeVariant: Record<Enums<"profile_status">, "default" | "secondary" | "destructive"> = {
  active: "default",
  pending: "secondary",
  disabled: "destructive",
};

type Profile = Tables<"profiles">;

export const AdminUsersTable = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load profiles", error);
      toast.error("Unable to load profiles");
      setProfiles([]);
    } else {
      setProfiles(data ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const handleStatusChange = async (
    id: string,
    status: Enums<"profile_status">
  ) => {
    const current = profiles.find((profile) => profile.id === id);
    if (!current || current.status === status) {
      return;
    }

    setUpdatingId(id);
    const { error } = await supabase
      .from("profiles")
      .update({ status })
      .eq("id", id);

    if (error) {
      console.error("Failed to update profile status", error);
      toast.error("Unable to update status");
    } else {
      toast.success("Status updated");
      setProfiles((prev) =>
        prev.map((profile) =>
          profile.id === id ? { ...profile, status } : profile
        )
      );
    }

    setUpdatingId(null);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>User approvals</CardTitle>
        <Button variant="outline" size="sm" onClick={loadProfiles} disabled={loading}>
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No users found yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Company</TableHead>
                <TableHead className="w-[220px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((profile) => (
                <TableRow key={profile.id}>
                  <TableCell className="font-medium">
                    {profile.first_name || profile.last_name
                      ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()
                      : "—"}
                  </TableCell>
                  <TableCell>{profile.email}</TableCell>
                  <TableCell>{profile.company_name ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Badge variant={statusBadgeVariant[profile.status]}>
                        {statusLabel[profile.status]}
                      </Badge>
                      <Select
                        value={profile.status}
                        onValueChange={(value) =>
                          handleStatusChange(
                            profile.id,
                            value as Enums<"profile_status">
                          )
                        }
                        disabled={updatingId === profile.id}
                      >
                        <SelectTrigger className="w-[150px]">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(statusLabel) as Enums<"profile_status">[]).map((value) => (
                            <SelectItem key={value} value={value}>
                              {statusLabel[value]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
