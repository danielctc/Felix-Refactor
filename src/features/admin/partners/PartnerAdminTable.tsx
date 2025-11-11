import { useEffect, useMemo, useRef, useState } from "react";
import type { PostgrestError } from "@supabase/supabase-js";
import { AlertCircle, EyeOff, ShieldAlert, Users, Zap, MoreVertical, Pencil, Trash2 } from "lucide-react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import {
  AUTO_HIDE_REASON,
  AUTO_HIDE_THRESHOLD_DAYS,
  usePartners,
  useUpdatePartner,
  type PartnerRow,
} from "@/features/partners";
import { PartnerEditDialog } from "./PartnerEditDialog";
import { PartnerDeleteDialog } from "./PartnerDeleteDialog";

const isMissingTableError = (error: PostgrestError | null) => error?.code === "42P01";

const getFreshnessState = (partner: PartnerRow) => {
  if (!partner.last_active_at) {
    return { label: "Unknown", variant: "outline" as const };
  }

  const lastActive = new Date(partner.last_active_at);
  if (Number.isNaN(lastActive.getTime())) {
    return { label: "Unknown", variant: "outline" as const };
  }

  const daysSinceActive = Math.floor((Date.now() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
  if (daysSinceActive <= 90) {
    return { label: "Fresh", variant: "default" as const };
  }
  if (daysSinceActive <= AUTO_HIDE_THRESHOLD_DAYS) {
    return { label: "Aging", variant: "secondary" as const };
  }
  return { label: "Stale", variant: "destructive" as const };
};

const getLastActiveMeta = (partner: PartnerRow) => {
  if (!partner.last_active_at) {
    return {
      relative: "No activity recorded",
      absolute: "—",
    };
  }
  const date = new Date(partner.last_active_at);
  if (Number.isNaN(date.getTime())) {
    return {
      relative: partner.last_active_at,
      absolute: partner.last_active_at,
    };
  }
  return {
    relative: formatDistanceToNow(date, { addSuffix: true }),
    absolute: date.toLocaleDateString(),
  };
};

const shouldEnqueueAutoHide = (partner: PartnerRow) => {
  if (partner.hidden) {
    return false;
  }
  if (!partner.last_active_at) {
    return false;
  }
  const lastActive = new Date(partner.last_active_at);
  if (Number.isNaN(lastActive.getTime())) {
    return false;
  }
  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - AUTO_HIDE_THRESHOLD_DAYS);
  return lastActive < thresholdDate;
};

export const PartnerAdminTable = () => {
  const { data, isPending, isError, error } = usePartners();
  const updatePartner = useUpdatePartner();
  const autoHiddenIdsRef = useRef(new Set<string>());
  const [editPartner, setEditPartner] = useState<PartnerRow | null>(null);
  const [deletePartner, setDeletePartner] = useState<PartnerRow | null>(null);

  const metrics = useMemo(() => {
    const partners = data ?? [];
    const sponsored = partners.filter((partner) => partner.sponsored).length;
    const visible = partners.filter((partner) => !partner.hidden).length;
    const autoHidden = partners.filter(
      (partner) => partner.hidden && partner.hidden_reason === AUTO_HIDE_REASON,
    ).length;

    return {
      total: partners.length,
      sponsored,
      visible,
      autoHidden,
    };
  }, [data]);

  useEffect(() => {
    const partners = data ?? [];
    const stalePartners = partners.filter(
      (partner) => shouldEnqueueAutoHide(partner) && !autoHiddenIdsRef.current.has(partner.id),
    );

    if (stalePartners.length === 0) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        await Promise.all(
          stalePartners.map(async (partner) => {
            autoHiddenIdsRef.current.add(partner.id);
            try {
              await updatePartner.mutateAsync({
                id: partner.id,
                updates: {
                  hidden: true,
                  hidden_reason: AUTO_HIDE_REASON,
                  manual_veto_required: true,
                },
                overrideRules: true,
              });
            } catch (mutationError) {
              autoHiddenIdsRef.current.delete(partner.id);
              throw mutationError;
            }
          }),
        );
        if (!cancelled) {
          toast.info(
            `${stalePartners.length} partner${stalePartners.length === 1 ? " was" : "s were"} auto-hidden due to inactivity.`,
          );
        }
      } catch (mutationError) {
        if (!cancelled) {
          const message =
            mutationError instanceof Error
              ? mutationError.message
              : "Failed to auto-hide inactive partners";
          toast.error(message);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [data, updatePartner]);

  const handleSponsoredChange = async (partner: PartnerRow, sponsored: boolean) => {
    try {
      await updatePartner.mutateAsync({
        id: partner.id,
        updates: { sponsored },
      });
      toast.success(
        sponsored
          ? `${partner.name} is now marked as sponsored`
          : `${partner.name} is no longer sponsored`,
      );
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update sponsored status";
      toast.error(message);
    }
  };

  const handleVisibilityChange = async (partner: PartnerRow, visible: boolean) => {
    try {
      const result = await updatePartner.mutateAsync({
        id: partner.id,
        updates: visible
          ? { hidden: false, hidden_reason: null, manual_veto_required: false }
          : {
              hidden: true,
              hidden_reason: partner.hidden_reason ?? "Hidden manually by admin",
              manual_veto_required: partner.manual_veto_required,
            },
      });

      if (visible && result.autoHiddenEnforced) {
        toast.info(
          `${partner.name} remains hidden because it has been inactive for more than ${AUTO_HIDE_THRESHOLD_DAYS} days. Review it in the manual veto queue to override.`,
        );
      } else {
        toast.success(visible ? `${partner.name} is now visible` : `${partner.name} is hidden`);
      }
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update partner visibility";
      toast.error(message);
    }
  };

  if (isError && isMissingTableError(error)) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Partners table not found</AlertTitle>
        <AlertDescription>
          The Supabase project does not currently expose a
          <code className="mx-1 rounded bg-muted px-1">partners</code> table. Apply the required migrations and retry.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Partner listings</CardTitle>
        <CardDescription>
          Monitor sponsorship allocations, freshness, and visibility. Changes enforce the configured governance rules.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
              <Users className="h-4 w-4" /> Total partners
            </div>
            <div className="mt-2 text-2xl font-semibold">{metrics.total}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
              <ShieldAlert className="h-4 w-4" /> Sponsored (max 2)
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-semibold">{metrics.sponsored}</span>
              <Badge variant={metrics.sponsored > 2 ? "destructive" : "outline"}>Limit 2</Badge>
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
              <Zap className="h-4 w-4" /> Visible partners
            </div>
            <div className="mt-2 text-2xl font-semibold">{metrics.visible}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
              <EyeOff className="h-4 w-4" /> Auto-hidden
            </div>
            <div className="mt-2 text-2xl font-semibold">{metrics.autoHidden}</div>
          </div>
        </div>

        <Separator />

        {isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 animate-pulse rounded bg-muted/50" />
            ))}
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Failed to load partners</AlertTitle>
            <AlertDescription>{error?.message}</AlertDescription>
          </Alert>
        ) : (data?.length ?? 0) === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No partners have been added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Sponsorship</TableHead>
                  <TableHead>Freshness</TableHead>
                  <TableHead>Last active</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.map((partner) => {
                  const freshness = getFreshnessState(partner);
                  const lastActive = getLastActiveMeta(partner);
                  return (
                    <TableRow key={partner.id}>
                      <TableCell className="align-top">
                        <div className="font-medium">{partner.name}</div>
                        {partner.tags?.length ? (
                          <div className="mt-1 flex flex-wrap gap-1 text-xs text-muted-foreground">
                            {partner.tags.map((tag) => (
                              <Badge key={tag} variant="outline">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                        {partner.manual_veto_required && (
                          <div className="mt-2 inline-flex items-center gap-1 text-xs text-amber-600">
                            <ShieldAlert className="h-3 w-3" /> Manual veto required
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="flex items-center gap-3">
                          <Switch
                            id={`sponsored-${partner.id}`}
                            checked={partner.sponsored}
                            onCheckedChange={(checked) => handleSponsoredChange(partner, checked)}
                        disabled={updatePartner.isPending}
                            aria-label={`Toggle sponsored status for ${partner.name}`}
                          />
                          <div className="text-sm text-muted-foreground">
                            {partner.sponsored ? "Sponsored" : "Organic"}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant={freshness.variant}>{freshness.label}</Badge>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {lastActive.relative}
                        </div>
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="text-sm text-muted-foreground">{lastActive.relative}</div>
                        <div className="text-xs text-muted-foreground">
                          {lastActive.absolute !== "—" ? `Last active ${lastActive.absolute}` : "No recorded date"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Engagement score: {Number(partner.engagement_score ?? 0).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell className="space-y-2 align-top">
                        <div className="flex items-center gap-3">
                          <Switch
                            id={`visibility-${partner.id}`}
                            checked={!partner.hidden}
                            onCheckedChange={(checked) => handleVisibilityChange(partner, checked)}
                            disabled={updatePartner.isPending}
                            aria-label={`Toggle visibility for ${partner.name}`}
                          />
                          <div className="text-sm text-muted-foreground">
                            {partner.hidden ? "Hidden" : "Visible"}
                          </div>
                        </div>
                        {partner.hidden_reason && (
                          <p className="text-xs text-muted-foreground">{partner.hidden_reason}</p>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditPartner(partner)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletePartner(partner)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        
        <PartnerEditDialog
          partner={editPartner}
          open={!!editPartner}
          onOpenChange={(open) => !open && setEditPartner(null)}
        />
        
        <PartnerDeleteDialog
          partner={deletePartner}
          open={!!deletePartner}
          onOpenChange={(open) => !open && setDeletePartner(null)}
        />
      </CardContent>
    </Card>
  );
};
