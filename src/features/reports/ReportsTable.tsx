import { useMemo, useState } from "react";
import { format, differenceInDays } from "date-fns";
import { RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useReports } from "./hooks";
import { StickyControls } from "./StickyControls";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { useReportActions } from "./useReportActions";
import { useToast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const formatDate = (value: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PPpp");
};

export const ReportsTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } = useReports();
  const { isAdmin } = useRequireAdmin();
  const { deleteReport, isDeleting } = useReportActions();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const handleDelete = async (report: typeof data[0]) => {
    try {
      await deleteReport(report);
      toast({
        title: "Report deleted",
        description: `${report.slug} has been removed`,
      });
    } catch (err) {
      console.error("Failed to delete report:", err);
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Failed to delete report",
        variant: "destructive",
      });
    }
  };

  const statuses = useMemo(() => {
    const unique = new Set<string>();
    data?.forEach((report) => {
      if (report.file_status) {
        unique.add(report.file_status);
      }
    });
    return Array.from(unique.values()).sort();
  }, [data]);

  const filteredReports = useMemo(() => {
    return (data ?? []).filter((report) => {
      const matchesSearch = searchTerm
        ? report.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
          report.stored_path.toLowerCase().includes(searchTerm.toLowerCase())
        : true;

      const matchesStatus =
        statusFilter === "all" || report.file_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [data, searchTerm, statusFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>Generated reports</CardTitle>
          <p className="text-sm text-muted-foreground">
            Track generated report files and their current availability status.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
          <Input
            placeholder="Search by slug or storage path"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="md:w-72"
          />
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value)}
          >
            <SelectTrigger className="md:w-48">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="md:w-auto"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            Failed to load reports: {error.message}
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {searchTerm || statusFilter !== "all"
              ? "No reports match the current filters."
              : "No reports have been generated yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Slug</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Storage path</TableHead>
                  <TableHead>Checksum</TableHead>
                  <TableHead>Expires</TableHead>
                  {isAdmin && <TableHead>Sticky</TableHead>}
                  <TableHead className="text-right">Created</TableHead>
                  {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">{report.slug}</TableCell>
                    <TableCell>
                      {report.file_status ? (
                        <Badge variant="secondary">{report.file_status}</Badge>
                      ) : (
                        <span className="text-muted-foreground">unknown</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {report.stored_path}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {report.file_sha256 ?? "—"}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const expiresAt = (report as { expires_at?: string | null }).expires_at;
                        if (!expiresAt) return <span className="text-xs text-muted-foreground">-</span>;
                        const daysRemaining = differenceInDays(new Date(expiresAt), new Date());
                        const variant = daysRemaining <= 7 ? "destructive" : daysRemaining <= 30 ? "outline" : "secondary";
                        return (
                          <Badge variant={variant} className="text-xs">
                            {daysRemaining <= 0 ? "Expired" : `${daysRemaining}d`}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <StickyControls report={report} />
                      </TableCell>
                    )}
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDate(report.created_at)}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isDeleting}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Report</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete <strong>{report.slug}</strong>? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(report)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    )}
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
