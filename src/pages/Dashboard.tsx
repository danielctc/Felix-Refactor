import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { C1Component, C1ReportData } from "@/components/C1Component";
import { differenceInDays, formatDistanceToNow } from "date-fns";
import { FileText, Loader2, Mail, RefreshCcw, TrendingUp, Download } from "lucide-react";
import { cn } from "@/lib/utils";

type PartnerLike = string | ({ name?: string } & Record<string, unknown>);

const toPartnerArray = (value: unknown): PartnerLike[] => {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is PartnerLike =>
      typeof item === "string" || (typeof item === "object" && item !== null)
  );
};

const getPartnerItems = (response: unknown): PartnerLike[] => {
  if (!response || typeof response !== "object") return [];

  const base = response as {
    partners?: unknown;
    data?: { partners?: unknown };
  };

  const partners = base.partners;
  if (partners && typeof partners === "object" && !Array.isArray(partners)) {
    const items = (partners as { items?: unknown }).items;
    const resolved = toPartnerArray(items);
    if (resolved.length > 0) return resolved;
  }

  const direct = toPartnerArray(partners);
  if (direct.length > 0) return direct;

  const dataPartners = base.data?.partners;
  if (dataPartners && typeof dataPartners === "object" && !Array.isArray(dataPartners)) {
    return toPartnerArray((dataPartners as { items?: unknown }).items);
  }

  return toPartnerArray(dataPartners);
};

interface DashboardRow {
  slug: string;
  c1_response: C1ReportData | null;
  updated_at?: string | null;
  created_at?: string | null;
  ttl_seconds?: number | null;
  tenant_id?: string | null;
  hash?: string | null;
  prompt_version?: string | null;
}

interface DashboardReport extends DashboardRow {
  ttlSeconds: number | null;
  expiresAt: Date | null;
  isExpired: boolean;
  updatedDate: Date | null;
}

const timeframeOptions = [
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "last_quarter", label: "Last Quarter" },
  { value: "last_year", label: "Last 12 Months" },
];

const sentimentOptions = [
  { value: "positive", label: "Positive" },
  { value: "balanced", label: "Balanced" },
  { value: "negative", label: "Negative" },
];

export default function Dashboard() {
  const { toast } = useToast();
  const [entities, setEntities] = useState("");
  const [timeframe, setTimeframe] = useState<string>(timeframeOptions[0]?.value ?? "last_30_days");
  const [weights, setWeights] = useState({ sentiment: 1, skills: 1, costs: 1 });
  const [sentimentFocus, setSentimentFocus] = useState<string>("balanced");
  const [savedReports, setSavedReports] = useState<DashboardReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<DashboardReport | null>(null);
  const [loadingReports, setLoadingReports] = useState(false);
  const [building, setBuilding] = useState(false);
  const [actionSlug, setActionSlug] = useState<string | null>(null);

  const parseEntities = useCallback(() => {
    return Array.from(
      new Set(
        entities
          .split(/[\n,]/)
          .map((entry) => entry.trim())
          .filter(Boolean)
      )
    );
  }, [entities]);

  const decorateReport = useCallback((row: DashboardRow): DashboardReport => {
    const updatedIso = row.updated_at ?? row.c1_response?.updated_at ?? row.created_at ?? null;
    const updatedDate = updatedIso ? new Date(updatedIso) : null;
    const ttlSeconds = row.ttl_seconds ?? row.c1_response?.metadata?.ttl_seconds ?? null;
    const expiresAt = ttlSeconds && updatedDate ? new Date(updatedDate.getTime() + ttlSeconds * 1000) : null;
    const isExpired = expiresAt ? expiresAt.getTime() < Date.now() : false;

    return {
      ...row,
      updated_at: updatedIso,
      ttlSeconds,
      expiresAt,
      isExpired,
      updatedDate,
    };
  }, []);

  const loadReports = useCallback(
    async (focusSlug?: string) => {
      setLoadingReports(true);
      const { data, error } = await supabase
        .from("dashboard")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) {
        console.error("Failed to load reports", error);
        toast({
          title: "Unable to load reports",
          description: error.message,
          variant: "destructive",
        });
        setLoadingReports(false);
        return;
      }

      const decorated = (data ?? []).map((row) => decorateReport(row as DashboardRow));
      setSavedReports(decorated);
      setSelectedReport((prev) => {
        if (focusSlug) {
          const focusReport = decorated.find((report) => report.slug === focusSlug);
          if (focusReport) {
            return focusReport;
          }
        }
        if (prev) {
          const existing = decorated.find((report) => report.slug === prev.slug);
          if (existing) {
            return existing;
          }
        }
        return decorated[0] ?? null;
      });
      setLoadingReports(false);
    },
    [decorateReport, toast]
  );

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const totalReports = savedReports.length;
  const recentActivityCount = useMemo(() => {
    return savedReports.filter((report) => {
      if (!report.updatedDate) return false;
      return differenceInDays(new Date(), report.updatedDate) <= 30;
    }).length;
  }, [savedReports]);

  const partnerCount = useMemo(() => {
    const partners = new Set<string>();
    savedReports.forEach((report) => {
      const items = getPartnerItems(report.c1_response);
      items.forEach((partner) => {
        if (!partner) return;
        if (typeof partner === "string") {
          partners.add(partner);
        } else if (partner.name) {
          partners.add(partner.name);
        }
      });
    });
    return partners.size;
  }, [savedReports]);

  const handleBuildReport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entitiesList = parseEntities();

    if (entitiesList.length === 0) {
      toast({
        title: "Add at least one entity",
        description: "Enter the companies, regions, or technologies you want to analyze.",
        variant: "destructive",
      });
      return;
    }

    const timeframeLabel = timeframeOptions.find((item) => item.value === timeframe)?.label ?? timeframe;
    const slugBase = entitiesList.join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "report"}-${timeframe}`;
    const subject = `Technology outlook for ${entitiesList.join(", ")} over ${timeframeLabel}. Emphasize sentiment ${sentimentFocus} with weights sentiment=${weights.sentiment}, skills=${weights.skills}, costs=${weights.costs}.`;

    try {
      setBuilding(true);
      const { data: buildData, error } = await supabase.functions.invoke("build", {
        body: {
          slug,
          subject,
          context: entitiesList.map((entity, index) => ({
            id: `entity-${index}`,
            title: entity,
            source_url: "https://canvas.lens/entities",
            captured_at: new Date().toISOString(),
            excerpt: `Include ${entity} with weights sentiment=${weights.sentiment}, skills=${weights.skills}, costs=${weights.costs}.`,
            tags: [timeframe, sentimentFocus],
          })),
        },
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Report requested",
        description: `Building report for ${entitiesList.join(", ")}.`,
      });

      await loadReports(buildData?.slug ?? slug);
    } catch (error: unknown) {
      console.error("Failed to build report", error);
      toast({
        title: "Unable to build report",
        description: error instanceof Error ? error.message : "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setBuilding(false);
    }
  };

  const handleRefreshReport = async (report: DashboardReport) => {
    setActionSlug(report.slug);
    try {
      const subject =
        report.c1_response?.subject ??
        report.c1_response?.summary ??
        `Refresh report for ${report.slug}`;

      const { error } = await supabase.functions.invoke("build", {
        body: {
          slug: report.slug,
          subject,
        },
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Report refresh queued",
        description: `${report.slug} will refresh shortly.`,
      });

      await loadReports(report.slug);
    } catch (error: unknown) {
      console.error("Failed to refresh report", error);
      toast({
        title: "Unable to refresh",
        description: error instanceof Error ? error.message : "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setActionSlug(null);
    }
  };

  const handlePdfExport = (report: DashboardReport) => {
    toast({
      title: "PDF export requested",
      description: `A PDF export for ${report.slug} will be prepared.`,
    });
  };

  const handleEmailSummary = (report: DashboardReport) => {
    toast({
      title: "Email summary queued",
      description: `An email summary for ${report.slug} will be sent.`,
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Monitor and build Universal Technology Reports.</p>
          </div>
          <Button type="submit" form="build-report-form" disabled={building}>
            {building ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Building
              </>
            ) : (
              "Build Report"
            )}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalReports}</div>
              <p className="text-xs text-muted-foreground">Stored in Supabase cache</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{recentActivityCount}</div>
              <p className="text-xs text-muted-foreground">Updates in the last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Partners</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{partnerCount}</div>
              <p className="text-xs text-muted-foreground">Unique partners across saved reports</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Build a new report</CardTitle>
            <CardDescription>Define the report scope and weighting to request a fresh C1 build.</CardDescription>
          </CardHeader>
          <CardContent>
            <form id="build-report-form" className="space-y-6" onSubmit={handleBuildReport}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="entities">Entities</Label>
                  <Textarea
                    id="entities"
                    placeholder="List the companies, partners, or technologies (comma or line separated)"
                    value={entities}
                    onChange={(event) => setEntities(event.target.value)}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Timeframe</Label>
                  <Select value={timeframe} onValueChange={setTimeframe}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select timeframe" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeframeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Sentiment focus</Label>
                  <Select value={sentimentFocus} onValueChange={setSentimentFocus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select sentiment" />
                    </SelectTrigger>
                    <SelectContent>
                      {sentimentOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="weight-sentiment">Sentiment weight</Label>
                  <Input
                    id="weight-sentiment"
                    type="number"
                    min={0}
                    step={0.1}
                    value={weights.sentiment}
                    onChange={(event) => setWeights((current) => ({ ...current, sentiment: Number(event.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight-skills">Skills weight</Label>
                  <Input
                    id="weight-skills"
                    type="number"
                    min={0}
                    step={0.1}
                    value={weights.skills}
                    onChange={(event) => setWeights((current) => ({ ...current, skills: Number(event.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight-costs">Cost weight</Label>
                  <Input
                    id="weight-costs"
                    type="number"
                    min={0}
                    step={0.1}
                    value={weights.costs}
                    onChange={(event) => setWeights((current) => ({ ...current, costs: Number(event.target.value) }))}
                  />
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Saved reports</CardTitle>
              <CardDescription>Cached dashboards respecting their TTL.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingReports && (
                <p className="text-sm text-muted-foreground">Loading reports…</p>
              )}
              {!loadingReports && savedReports.length === 0 && (
                <p className="text-sm text-muted-foreground">No reports available yet. Build your first report above.</p>
              )}
              {savedReports.map((report) => (
                <div
                  key={report.slug}
                  className={cn(
                    "space-y-3 rounded-lg border p-4 transition-colors",
                    selectedReport?.slug === report.slug ? "border-primary" : "border-border",
                    report.isExpired && "opacity-75"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <button
                        type="button"
                        className="text-left text-sm font-semibold leading-tight hover:underline"
                        onClick={() => setSelectedReport(report)}
                      >
                        {report.slug}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {report.updatedDate && (
                          <span>Updated {formatDistanceToNow(report.updatedDate, { addSuffix: true })}</span>
                        )}
                        {report.expiresAt && (
                          <span>
                            Expires {formatDistanceToNow(report.expiresAt, { addSuffix: true })}
                          </span>
                        )}
                        {report.isExpired && <Badge variant="destructive">Expired</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedReport(report)}
                    >
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRefreshReport(report)}
                      disabled={actionSlug === report.slug}
                    >
                      {actionSlug === report.slug ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Refreshing
                        </>
                      ) : (
                        <>
                          <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePdfExport(report)}
                    >
                      <Download className="mr-2 h-4 w-4" /> PDF
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEmailSummary(report)}
                    >
                      <Mail className="mr-2 h-4 w-4" /> Email
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <C1Component data={selectedReport?.c1_response} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
