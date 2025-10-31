import type { PostgrestError } from "@supabase/supabase-js";
import { AlertCircle, Gavel, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AUTO_HIDE_REASON,
  AUTO_HIDE_THRESHOLD_DAYS,
  usePartners,
  useUpdatePartner,
  type PartnerRow,
} from "@/features/partners";
import { toast } from "sonner";

const isMissingTableError = (error: PostgrestError | null) => error?.code === "42P01";

const getLastActiveDetail = (partner: PartnerRow) => {
  if (!partner.last_active_at) {
    return "No activity recorded";
  }
  const date = new Date(partner.last_active_at);
  if (Number.isNaN(date.getTime())) {
    return partner.last_active_at;
  }
  return formatDistanceToNow(date, { addSuffix: true });
};

export const ManualVetoQueue = () => {
  const { data, isLoading, isError, error, refetch, isRefetching } = usePartners();
  const updatePartner = useUpdatePartner();

  const queue = (data ?? []).filter((partner) => partner.manual_veto_required);

  const handleOverride = async (partner: PartnerRow) => {
    try {
      await updatePartner.mutateAsync({
        id: partner.id,
        updates: { hidden: false, hidden_reason: null, manual_veto_required: false },
        overrideRules: true,
      });
      toast.success(`${partner.name} has been restored to visibility.`);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to override partner visibility";
      toast.error(message);
    }
  };

  const handleKeepHidden = async (partner: PartnerRow) => {
    try {
      await updatePartner.mutateAsync({
        id: partner.id,
        updates: {
          hidden: true,
          manual_veto_required: false,
          hidden_reason: partner.hidden_reason ?? AUTO_HIDE_REASON,
        },
        overrideRules: true,
      });
      toast.success(`${partner.name} will remain hidden.`);
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to confirm partner hidden state";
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
          <code className="mx-1 rounded bg-muted px-1">partners</code> table. Apply migrations to manage the veto queue.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>Manual veto queue</CardTitle>
          <CardDescription>
            Review partners that were auto-hidden for inactivity beyond {AUTO_HIDE_THRESHOLD_DAYS} days and decide whether to
            reinstate them.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-24 animate-pulse rounded bg-muted/50" />
            ))}
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Failed to load partners</AlertTitle>
            <AlertDescription>{error?.message}</AlertDescription>
          </Alert>
        ) : queue.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No partners are awaiting manual review.
          </div>
        ) : (
          <div className="space-y-4">
            {queue.map((partner) => (
              <div key={partner.id} className="rounded-lg border p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Gavel className="h-4 w-4 text-amber-600" />
                      <span className="font-medium">{partner.name}</span>
                      <Badge variant="outline">Auto-hidden</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {partner.hidden_reason ?? AUTO_HIDE_REASON}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Last activity: {getLastActiveDetail(partner)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => handleKeepHidden(partner)}
                      disabled={updatePartner.isLoading}
                    >
                      Keep hidden
                    </Button>
                    <Button onClick={() => handleOverride(partner)} disabled={updatePartner.isLoading}>
                      Restore visibility
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
