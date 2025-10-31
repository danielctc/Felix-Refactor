import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Loader2, MoreHorizontal, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

import { useReports, type ReportRow } from "./hooks";
import { useReportActions } from "./useReportActions";

export const REPORT_CACHE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const getReportType = (report: ReportRow) => {
  const candidate =
    (report as { type?: string | null }).type ??
    (report as { report_type?: string | null }).report_type ??
    (report.status ?? null);

  if (candidate) {
    return candidate;
  }

  const content = report.content;

  if (content && typeof content === "object") {
    const meta = (content as Record<string, unknown>).meta as
      | (Record<string, unknown> & { report_type?: string; type?: string })
      | undefined;

    const metaType =
      meta?.report_type ??
      meta?.type ??
      (typeof meta?.["category"] === "string" ? (meta?.["category"] as string) : undefined);

    if (metaType) {
      return metaType;
    }
  }

  return "unknown";
};

const getScopeLabel = (report: ReportRow) => (report.tenant_id ? "Tenant" : "Global");

const isWithinTtl = (report: ReportRow, nowMs: number) => {
  if (!report.created_at) return false;
  const createdAt = new Date(report.created_at).getTime();
  if (Number.isNaN(createdAt)) return false;
  return nowMs - createdAt <= REPORT_CACHE_TTL_SECONDS * 1000;
};

const getTtlBadge = (report: ReportRow, nowMs: number) => {
  if (!report.created_at) {
    return {
      label: "TTL unknown",
      variant: "outline" as const,
    };
  }

  const createdAt = new Date(report.created_at).getTime();
  if (Number.isNaN(createdAt)) {
    return {
      label: "TTL unknown",
      variant: "outline" as const,
    };
  }

  const expiresAt = createdAt + REPORT_CACHE_TTL_SECONDS * 1000;
  const secondsRemaining = Math.max(0, Math.floor((expiresAt - nowMs) / 1000));

  const variant = secondsRemaining < REPORT_CACHE_TTL_SECONDS * 0.1
    ? ("destructive" as const)
    : secondsRemaining < REPORT_CACHE_TTL_SECONDS * 0.5
      ? ("outline" as const)
      : ("secondary" as const);

  const humanExpiry = formatDistanceToNow(expiresAt, { addSuffix: true });

  return {
    label: `Fresh · expires ${humanExpiry}`,
    variant,
  };
};

const getSummary = (report: ReportRow) => {
  if (report.summary) return report.summary;

  const content = report.content;
  if (content && typeof content === "object") {
    const summary = (content as Record<string, unknown>).summary;
    if (typeof summary === "string") {
      return summary;
    }
  }

  return "No summary available.";
};

const getSearchableText = (report: ReportRow) =>
  [report.slug, report.subject, getReportType(report), getScopeLabel(report)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

export const ReportsGrid = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch, isRefetching } = useReports();
  const { openInCanvas, emailSummary, exportPdf, deleteReport, isOpening, isEmailing, isExporting, isDeleting } =
    useReportActions();

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");

  const nowMs = Date.now();

  const freshReports = useMemo(() => {
    if (!data) return [];
    return data
      .filter((report) => isWithinTtl(report, nowMs))
      .sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });
  }, [data, nowMs]);

  const visibleTypes = useMemo(() => {
    const typeSet = new Set<string>();
    freshReports.forEach((report) => {
      const type = getReportType(report);
      if (type) {
        typeSet.add(type);
      }
    });
    return Array.from(typeSet.values()).sort((a, b) => a.localeCompare(b));
  }, [freshReports]);

  const filteredReports = useMemo(() => {
    return freshReports.filter((report) => {
      const matchesSearch = searchTerm
        ? getSearchableText(report).includes(searchTerm.toLowerCase())
        : true;

      const reportType = getReportType(report);
      const matchesType = typeFilter === "all" || reportType === typeFilter;

      const scope = getScopeLabel(report).toLowerCase();
      const matchesScope = scopeFilter === "all" || scope === scopeFilter;

      return matchesSearch && matchesType && matchesScope;
    });
  }, [freshReports, scopeFilter, searchTerm, typeFilter]);

  const reportsToRender = useMemo(() => filteredReports.slice(0, 12), [filteredReports]);

  const handleOpen = async (report: ReportRow) => {
    try {
      await openInCanvas(report);
      navigate(`/d/${report.slug}`);
    } catch (err) {
      console.error("Failed to open report", err);
      toast({
        title: "Unable to open report",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  const handleEmailSummary = async (report: ReportRow) => {
    try {
      await emailSummary(report);
    } catch (err) {
      console.error("Failed to email summary", err);
      toast({
        title: "Unable to email summary",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  const handleExportPdf = async (report: ReportRow) => {
    try {
      await exportPdf(report);
    } catch (err) {
      console.error("Failed to export report", err);
      toast({
        title: "Unable to export report",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (report: ReportRow) => {
    const confirmed = window.confirm(`Delete cached report ${report.slug}?`);
    if (!confirmed) return;

    try {
      await deleteReport(report);
    } catch (err) {
      console.error("Failed to delete report", err);
      toast({
        title: "Unable to delete report",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent reports</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/60 bg-destructive/10">
        <CardHeader>
          <CardTitle className="text-destructive">Unable to load reports</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : "An unknown error occurred."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <CardTitle>Recent reports</CardTitle>
            <p className="text-sm text-muted-foreground">
              Showing the 12 most recent cached reports within the {Math.floor(REPORT_CACHE_TTL_SECONDS / (60 * 60 * 24))}-day TTL.
            </p>
          </div>
          <div className="flex flex-col gap-2 md:flex-row">
            <Input
              placeholder="Search reports"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="md:w-64"
            />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger aria-label="Filter by type" className="md:w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {visibleTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={scopeFilter} onValueChange={setScopeFilter}>
              <SelectTrigger aria-label="Filter by scope" className="md:w-40">
                <SelectValue placeholder="Scope" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All scopes</SelectItem>
                <SelectItem value="tenant">Tenant</SelectItem>
                <SelectItem value="global">Global</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isRefetching}
              className="md:w-auto"
            >
              {isRefetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {reportsToRender.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            {searchTerm || typeFilter !== "all" || scopeFilter !== "all"
              ? "No reports match the current filters within the TTL."
              : "No cached reports are available within the TTL window."}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {reportsToRender.map((report) => {
              const reportType = getReportType(report);
              const ttlBadge = getTtlBadge(report, nowMs);
              const scopeLabel = getScopeLabel(report);

              return (
                <Card key={report.id} className="flex h-full flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <CardTitle className="text-lg font-semibold">
                          {report.subject ?? report.slug}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {getSummary(report)}
                        </p>
                      </div>
                      <Badge variant="secondary" className="shrink-0 capitalize">
                        {reportType}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-4 text-sm">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="capitalize">
                        {scopeLabel}
                      </Badge>
                      <Badge variant={ttlBadge.variant}>{ttlBadge.label}</Badge>
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div className="font-mono text-xs text-foreground">{report.slug}</div>
                      <div>
                        Created {report.created_at ? formatDistanceToNow(new Date(report.created_at), { addSuffix: true }) : "unknown"}
                      </div>
                      <div>Stored at {report.stored_path}</div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleOpen(report)}
                      disabled={isOpening}
                    >
                      Open in canvas
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          aria-label={`Actions for ${report.slug}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onSelect={(event) => {
                            event.preventDefault();
                            handleEmailSummary(report);
                          }}
                          disabled={isEmailing}
                        >
                          Email summary
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={(event) => {
                            event.preventDefault();
                            handleExportPdf(report);
                          }}
                          disabled={isExporting}
                        >
                          Export PDF
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className={cn("text-destructive focus:text-destructive")}
                          onSelect={(event) => {
                            event.preventDefault();
                            handleDelete(report);
                          }}
                          disabled={isDeleting}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
