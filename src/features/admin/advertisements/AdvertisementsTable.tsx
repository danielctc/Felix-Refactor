import { useMemo } from "react";
import { format } from "date-fns";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  useAdvertisements,
  useUpdateAdvertisementStatus,
  type AdvertisementStatus,
} from "./hooks";
import { AdvertisementCreateDialog } from "./AdvertisementCreateDialog";
import { toast } from "sonner";
import type { PostgrestError } from "@supabase/supabase-js";

const STATUS_OPTIONS: AdvertisementStatus[] = [
  "draft",
  "scheduled",
  "active",
  "paused",
  "ended",
];

const formatDate = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PP");
};

const isMissingTableError = (error: PostgrestError | null) =>
  error?.code === "42P01";

export const AdvertisementsTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } = useAdvertisements();
  const updateStatus = useUpdateAdvertisementStatus();

  const totals = useMemo(() => {
    return (data ?? []).reduce(
      (acc, item) => {
        acc.impressions += item.impressions ?? 0;
        acc.clicks += item.clicks ?? 0;
        acc.spend += item.spend ?? 0;
        return acc;
      },
      { impressions: 0, clicks: 0, spend: 0 },
    );
  }, [data]);

  const handleStatusChange = async (
    id: string,
    status: AdvertisementStatus,
  ) => {
    try {
      await updateStatus.mutateAsync({ id, status });
      toast.success("Advertisement status updated");
    } catch (mutationError) {
      toast.error(
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update advertisement",
      );
    }
  };

  if (isError && isMissingTableError(error)) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Advertisements table not found</AlertTitle>
        <AlertDescription>
          The Supabase project does not currently expose an
          <code className="mx-1 rounded bg-muted px-1">advertisements</code> table.
          Ensure the latest database migrations have been applied.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>Ad inventory</CardTitle>
          <p className="text-sm text-muted-foreground">
            Review live and scheduled advertisements, then adjust their delivery state.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <AdvertisementCreateDialog />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Total impressions</div>
            <div className="text-2xl font-semibold">{totals.impressions.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Total clicks</div>
            <div className="text-2xl font-semibold">{totals.clicks.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs uppercase text-muted-foreground">Spend (estimate)</div>
            <div className="text-2xl font-semibold">£{totals.spend.toFixed(2)}</div>
          </div>
        </div>

        <Separator />

        {isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-12 animate-pulse rounded bg-muted/50" />
            ))}
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Failed to load advertisements</AlertTitle>
            <AlertDescription>{error?.message}</AlertDescription>
          </Alert>
        ) : (data?.length ?? 0) === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No advertisements have been configured yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Placement</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Flight</TableHead>
                  <TableHead className="text-right">Impr.</TableHead>
                  <TableHead className="text-right">Clicks</TableHead>
                  <TableHead className="text-right">Spend (£)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.map((ad) => (
                  <TableRow key={ad.id}>
                    <TableCell className="font-medium">{ad.name}</TableCell>
                    <TableCell>{ad.placement ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {ad.status && <Badge variant="secondary">{ad.status}</Badge>}
                        <Select
                          value={ad.status ?? "draft"}
                          onValueChange={(value) =>
                            handleStatusChange(ad.id, value as AdvertisementStatus)
                          }
                          disabled={updateStatus.isPending}
                        >
                          <SelectTrigger className="h-8 w-32">
                            <SelectValue />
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
                    </TableCell>
                    <TableCell>
                      {formatDate(ad.starts_at)} - {formatDate(ad.ends_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {ad.impressions?.toLocaleString() ?? "0"}
                    </TableCell>
                    <TableCell className="text-right">
                      {ad.clicks?.toLocaleString() ?? "0"}
                    </TableCell>
                    <TableCell className="text-right">
                      {ad.spend ? ad.spend.toFixed(2) : "0.00"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
