import { useMemo, useState, useEffect } from "react";
import { formatDistanceToNow, differenceInDays } from "date-fns";
import { Award, Loader2, MoreHorizontal, Pin, RefreshCw, Users, Share2, Lock, Globe } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import ctcLogo from "@/assets/ctc-logo.png";
import { getReportTypeIdentity, getBaseReportType } from "@/features/report-types/visual-identity";
import { getIcon } from "@/lib/report-type-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { AdSlot } from "@/features/advertisements/AdSlot";
import { ReportTypeOverride } from "@/features/reports/ReportTypeOverride";
import { ReportEditDialog } from "@/features/reports/ReportEditDialog";
import { FeaturedToggle } from "./FeaturedToggle";
import { StickyControls } from "./StickyControls";
import { useReports, type ReportRow } from "./hooks";
import { useReportActions } from "./useReportActions";
import { ReportShareDialog } from "./ReportShareDialog";
import { BlueTealBackground } from "@/components/ui/animated-backgrounds/BlueTealBackground";
import { PurplePinkBackground } from "@/components/ui/animated-backgrounds/PurplePinkBackground";
import { GoldOrangeBackground } from "@/components/ui/animated-backgrounds/GoldOrangeBackground";
// TTL filter disabled - show all reports regardless of age
export const REPORT_CACHE_TTL_SECONDS = Number.MAX_SAFE_INTEGER; // Show all reports

const getReportType = (report: ReportRow) => {
  // Priority 1: Admin override (display_type)
  const displayType = (report as { display_type?: string | null }).display_type;
  if (displayType) {
    return displayType;
  }
  
  // Priority 2: Database report_type column
  const reportType = (report as { report_type?: string | null }).report_type;
  if (reportType) {
    return reportType;
  }
  
  // Priority 3: Extract from slug
  if (report.slug) {
    const prefix = report.slug.split('-')[0];
    if (['comparison', 'practice', 'technology', 'vendor'].includes(prefix)) {
      return prefix;
    }
  }
  
  // Priority 4: Legacy fallback
  const candidate = (report as {
    type?: string | null;
  }).type ?? report.status ?? null;
  if (candidate) {
    return candidate;
  }
  
  const content = report.content;
  if (content && typeof content === "object") {
    const meta = (content as Record<string, unknown>).meta as (Record<string, unknown> & {
      report_type?: string;
      type?: string;
    }) | undefined;
    const metaType = meta?.report_type ?? meta?.type ?? (typeof meta?.["category"] === "string" ? meta?.["category"] as string : undefined);
    if (metaType) {
      return metaType;
    }
  }
  
  return "other";
};

const formatReportTypeLabel = (type: string) => {
  const typeMap: Record<string, string> = {
    'comparison': 'Comparison',
    'practice': 'Practice',
    'technology': 'Technology',
    'vendor': 'Vendor',
    'other': 'Other'
  };
  return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
};
const getScopeLabel = (report: ReportRow) => report.tenant_id ? "Tenant" : "Global";
const isWithinTtl = (report: ReportRow, nowMs: number) => {
  if (!report.created_at) return false;
  const createdAt = new Date(report.created_at).getTime();
  if (Number.isNaN(createdAt)) return false;
  return nowMs - createdAt <= REPORT_CACHE_TTL_SECONDS * 1000;
};
const getExpiryBadge = (report: ReportRow) => {
  const expiresAt = (report as { expires_at?: string | null }).expires_at;
  if (!expiresAt) {
    return {
      label: "No expiry",
      variant: "outline" as const
    };
  }
  const daysRemaining = differenceInDays(new Date(expiresAt), new Date());
  
  if (daysRemaining <= 0) {
    return {
      label: "Expired",
      variant: "destructive" as const
    };
  }
  if (daysRemaining <= 7) {
    return {
      label: `Expires in ${daysRemaining}d`,
      variant: "destructive" as const
    };
  }
  if (daysRemaining <= 30) {
    return {
      label: `Expires in ${daysRemaining}d`,
      variant: "outline" as const
    };
  }
  return {
    label: `Expires in ${daysRemaining}d`,
    variant: "secondary" as const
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
const getSearchableText = (report: ReportRow) => [report.slug, report.subject, getReportType(report), getScopeLabel(report)].filter(Boolean).join(" ").toLowerCase();
const PREVIEW_GRADIENTS = ["linear-gradient(135deg, hsl(var(--primary) / 0.25) 0%, hsl(var(--chart-2) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--chart-3) / 0.25) 0%, hsl(var(--chart-5) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--chart-4) / 0.25) 0%, hsl(var(--accent) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--secondary) / 0.25) 0%, hsl(var(--primary) / 0.35) 100%)"];
const getPreviewGradient = (slug: string, index: number) => {
  if (slug.length === 0) {
    return PREVIEW_GRADIENTS[index % PREVIEW_GRADIENTS.length];
  }
  const charCode = slug.charCodeAt(0) + index;
  return PREVIEW_GRADIENTS[charCode % PREVIEW_GRADIENTS.length];
};
const getInitials = (value: string) => {
  if (!value) return "";
  const words = value.split(/[^a-zA-Z0-9]+/).filter(Boolean).slice(0, 3);
  if (words.length === 0) return value.slice(0, 2).toUpperCase();
  return words.map(word => word.charAt(0)).join("").slice(0, 3).toUpperCase();
};
export const ReportsGrid = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const {
    isAdmin
  } = useDashboardAuth();
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isRefetching
  } = useReports();
  const {
    openInCanvas,
    emailSummary,
    exportPdf,
    deleteReport,
    isOpeningReport,
    isEmailing,
    isExporting,
    isDeleting
  } = useReportActions();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportRow | null>(null);
  const itemsPerPage = 12;
  const nowMs = Date.now();
  const freshReports = useMemo(() => {
    if (!data) return [];
    return data.filter(report => isWithinTtl(report, nowMs)).sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    });
  }, [data, nowMs]);
  const visibleTypes = useMemo(() => {
    const typeSet = new Set<string>();
    freshReports.forEach(report => {
      const type = getReportType(report);
      if (type) {
        typeSet.add(type);
      }
    });
    return Array.from(typeSet.values()).sort((a, b) => a.localeCompare(b));
  }, [freshReports]);
  const filteredReports = useMemo(() => {
    return freshReports.filter(report => {
      const matchesSearch = searchTerm ? getSearchableText(report).includes(searchTerm.toLowerCase()) : true;
      const reportType = getReportType(report);
      const matchesType = typeFilter === "all" || reportType === typeFilter;
      const scope = getScopeLabel(report).toLowerCase();
      const matchesScope = scopeFilter === "all" || scope === scopeFilter;
      return matchesSearch && matchesType && matchesScope;
    });
  }, [freshReports, scopeFilter, searchTerm, typeFilter]);
  
  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, scopeFilter]);
  
  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const reportsToRender = useMemo(() => filteredReports.slice(startIndex, endIndex), [filteredReports, startIndex, endIndex]);
  
  // Keyboard navigation for pagination
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (totalPages <= 1) return;
      
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentPage(p => Math.max(1, p - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentPage(p => Math.min(totalPages, p + 1));
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalPages]);
  const handleOpen = async (report: ReportRow) => {
    console.log('handleOpen called for report:', report.slug);
    try {
      await openInCanvas(report);
      console.log('Navigation to:', `/d/${report.slug}`);
      navigate(`/d/${report.slug}`);
    } catch (err) {
      console.error("Failed to open report", err);
      toast({
        title: "Unable to open report",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive"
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
        variant: "destructive"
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
        variant: "destructive"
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
        variant: "destructive"
      });
    }
  };
  if (isPending) {
    return <Card>
        <CardHeader>
          <CardTitle>Recent reports</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({
          length: 6
        }).map((_, index) => <Skeleton key={index} className="h-48 w-full" />)}
        </CardContent>
      </Card>;
  }
  if (isError) {
    return <Card className="border-destructive/60 bg-destructive/10">
        <CardHeader>
          <CardTitle className="text-destructive">Unable to load reports</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : "An unknown error occurred."}
          </p>
        </CardContent>
      </Card>;
  }
  return <Card>
      <CardHeader>
        <div className="reports-grid-controls flex flex-col gap-2 md:flex-row md:items-center">
          <Input placeholder="Search reports" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} className="h-10 md:w-64" />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger aria-label="Filter by type" className="h-10 md:w-40">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {visibleTypes.map(type => <SelectItem key={type} value={type}>
                  {formatReportTypeLabel(type)}
                </SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger aria-label="Filter by scope" className="h-10 md:w-40">
              <SelectValue placeholder="Scope" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All scopes</SelectItem>
              <SelectItem value="tenant">Tenant</SelectItem>
              <SelectItem value="global">Global</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => refetch()} disabled={isRefetching} className="h-10 md:w-auto">
            {isRefetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {reportsToRender.length === 0 ? <div className="py-12 text-center text-sm text-muted-foreground">
            {searchTerm || typeFilter !== "all" || scopeFilter !== "all" ? "No reports match the current filters within the TTL." : "No cached reports are available within the TTL window."}
          </div> : <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {reportsToRender.map((report, index) => {
          const reportType = getReportType(report);
          const baseType = getBaseReportType(reportType);
          const identity = getReportTypeIdentity(reportType);
          const TypeIcon = getIcon(reportType);
          const colors = isDark ? identity.colors.dark : identity.colors.light;
          const typeGradient = isDark ? identity.gradients.dark.card : identity.gradients.light.card;
          
          // Map report types to contextual images (like deep research reports)
          const reportTypeImages: Record<string, string> = {
            comparison: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop&auto=format",
            vendor: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=200&fit=crop&auto=format",
            technology: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=200&fit=crop&auto=format",
            practice: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop&auto=format",
          };
          
          // Map report types to animated backgrounds
          const AnimatedBackground = {
            comparison: PurplePinkBackground,
            vendor: BlueTealBackground,
            technology: BlueTealBackground,
            practice: GoldOrangeBackground,
          }[baseType] || null;
          
          const ttlBadge = getExpiryBadge(report);
          const scopeLabel = getScopeLabel(report);
          const featuredType = (report as any).featured_type;
          const updatedAt = report.updated_at ?? report.created_at ?? null;
          const updatedLabel = updatedAt ? formatDistanceToNow(new Date(updatedAt), {
            addSuffix: true
          }) : "unknown";
          const summary = getSummary(report);
          
          return <article key={report.id} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                  {/* Full card animated background */}
                  {AnimatedBackground && (
                    <div className="absolute inset-0 opacity-50">
                      <AnimatedBackground />
                    </div>
                  )}
                  
                  {/* Themed header with contextual image or gradient */}
                  <div 
                    className="relative h-28 w-full overflow-hidden z-10"
                  >
                    {reportTypeImages[baseType] ? (
                      <img 
                        src={reportTypeImages[baseType]} 
                        alt={`${baseType} report`}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0" style={{ background: typeGradient }} />
                    )}
                    
                    {/* Overlay gradient for better text readability */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/60" />
                    
                    {/* Report Type Icon */}
                    <div className="absolute left-4 top-4">
                      <div 
                        className="rounded-lg p-2 backdrop-blur-sm"
                        style={{ 
                          backgroundColor: 'rgba(255, 255, 255, 0.2)',
                          border: '1px solid rgba(255, 255, 255, 0.3)'
                        }}
                      >
                        <TypeIcon 
                          className="h-5 w-5 text-white"
                          strokeWidth={2}
                        />
                      </div>
                    </div>

                    {/* Logo for Analyst Pick */}
                    {featuredType === 'analyst_pick' && (
                      <div className="absolute left-4 bottom-3">
                        <img src={ctcLogo} alt="CTC Logo" className="h-6 w-auto drop-shadow-lg" />
                      </div>
                    )}

                    {/* Featured Badge */}
                    {featuredType && <span 
                      className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide shadow-lg backdrop-blur-sm bg-white/20 text-white border border-white/30"
                    >
                        {featuredType === 'analyst_pick' && <Award className="h-3 w-3" />}
                        {featuredType === 'community_pick' && <Users className="h-3 w-3" />}
                        {featuredType === 'analyst_pick' ? 'Analyst Pick' : 'Community Pick'}
                      </span>}
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5 relative z-10">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg font-semibold leading-tight">
                          {report.subject ?? report.title ?? report.slug}
                        </h3>
                        
                      </div>
                      
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Badge 
                          variant="outline" 
                          className="capitalize"
                          style={{ 
                            borderColor: `hsl(${colors.primary} / 0.3)`,
                            color: `hsl(${colors.primary})`
                          }}
                        >
                          {formatReportTypeLabel(identity.name)}
                        </Badge>
                        {isAdmin && (
                          <ReportTypeOverride
                            reportSlug={report.slug!}
                            currentDisplayType={(report as any).display_type}
                            currentReportType={reportType}
                            onUpdate={() => refetch()}
                          />
                        )}
                      </div>
                      {(report as any).is_public ? (
                        <Badge variant="outline" className="gap-1">
                          <Globe className="h-3 w-3" />
                          Public
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Lock className="h-3 w-3" />
                          Private
                        </Badge>
                      )}
                      <Badge variant="outline" className="capitalize">
                        {scopeLabel}
                      </Badge>
                      <Badge variant={ttlBadge.variant}>{ttlBadge.label}</Badge>
                      {(report as any).generation_count && (report as any).generation_count > 1 && (
                        <Badge variant="secondary" className="gap-1">
                          <RefreshCw className="h-3 w-3" />
                          v{(report as any).generation_count}
                        </Badge>
                      )}
                      {report.prompt_version && <Badge variant="outline">Prompt v{report.prompt_version}</Badge>}
                    </div>
                    <div className="mt-auto space-y-1 text-xs text-muted-foreground">
                      <div>Updated {updatedLabel}</div>
                      {report.stored_path && <div>Stored at {report.stored_path}</div>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t bg-muted/40 p-4 relative z-10">
                    <div className="flex items-center gap-2">
                      <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => handleOpen(report)} disabled={isOpeningReport(report.id)}>
                        {isOpeningReport(report.id) ? "Opening..." : "Open in canvas"}
                      </Button>
                      <ReportShareDialog report={report} />
                      {isAdmin && <FeaturedToggle reportSlug={report.slug!} currentFeaturedType={(report as any).featured_type} onUpdate={() => refetch()} />}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Actions for ${report.slug}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {isAdmin && <>
                          <div className="px-2 py-1.5">
                            <StickyControls report={report} />
                          </div>
                          <DropdownMenuItem onSelect={event => {
                            event.preventDefault();
                            setSelectedReport(report);
                            setEditDialogOpen(true);
                          }}>
                            Edit Report
                          </DropdownMenuItem>
                        </>}
                        <DropdownMenuItem onSelect={event => {
                    event.preventDefault();
                    handleEmailSummary(report);
                  }} disabled={isEmailing}>
                          Email summary
                        </DropdownMenuItem>
                        <DropdownMenuItem className={cn("text-destructive focus:text-destructive")} onSelect={event => {
                    event.preventDefault();
                    handleDelete(report);
                  }} disabled={isDeleting}>
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </article>;
        })}
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-4">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredReports.length)} of {filteredReports.length} reports
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className={cn(
                        "cursor-pointer",
                        currentPage === 1 && "pointer-events-none opacity-50"
                      )}
                    />
                  </PaginationItem>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          onClick={() => setCurrentPage(pageNum)}
                          isActive={currentPage === pageNum}
                          className="cursor-pointer"
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className={cn(
                        "cursor-pointer",
                        currentPage === totalPages && "pointer-events-none opacity-50"
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </>}

        {selectedReport && (
          <ReportEditDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            reportId={selectedReport.id}
            currentTitle={selectedReport.title || selectedReport.slug || ""}
            currentStatus={selectedReport.status as 'draft' | 'published' | 'archived'}
            currentContent={selectedReport.content}
            onSuccess={() => {
              refetch();
              setSelectedReport(null);
            }}
          />
        )}
      </CardContent>
    </Card>;
};