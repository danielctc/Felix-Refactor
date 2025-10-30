import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, FileText, TrendingUp, Download, Mail, Loader2 } from "lucide-react";

export default function Dashboard() {
  const [slug, setSlug] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    if (!slug) {
      toast({
        title: "Missing report slug",
        description: "Enter the report slug you want to export.",
        variant: "destructive",
      });
      return;
    }

    setExportLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("export", {
        body: { slug },
      });

      if (error) {
        throw error;
      }

      const signedUrl = (data as { signedUrl?: string })?.signedUrl;

      toast({
        title: "Export complete",
        description: signedUrl
          ? "Your PDF export is ready. It will open in a new tab."
          : "The report export completed successfully.",
      });

      if (signedUrl) {
        globalThis.open?.(signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!slug || !recipientEmail) {
      toast({
        title: "Missing information",
        description: "Provide both the report slug and a recipient email.",
        variant: "destructive",
      });
      return;
    }

    setEmailLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("email-summary", {
        body: {
          slug,
          to: recipientEmail,
        },
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Summary email sent",
        description: `Delivery queued successfully${
          (data as { emailId?: string })?.emailId ? " (Ref #" + (data as { emailId?: string }).emailId + ")" : ""
        }`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Email failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setEmailLoading(false);
    }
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

        <Card>
          <CardHeader>
            <CardTitle>Report Actions</CardTitle>
            <CardDescription>Export dashboards and send summary emails using Supabase Functions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="report-slug">Report slug</Label>
                <Input
                  id="report-slug"
                  placeholder="e.g. universal-tech-update"
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recipient-email">Recipient email</Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="team@example.com"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleExport} disabled={exportLoading || !slug}>
                {exportLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export PDF
              </Button>
              <Button
                variant="outline"
                onClick={handleSendEmail}
                disabled={emailLoading || !slug || !recipientEmail}
              >
                {emailLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="mr-2 h-4 w-4" />
                )}
                Send summary email
              </Button>
            </div>
          </CardContent>
        </Card>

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
