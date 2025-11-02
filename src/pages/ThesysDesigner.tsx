import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { GenUIRenderer } from "@/components/GenUIRenderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

import { publishDesign, requestC1 } from "@/lib/thesys";

const DEFAULT_PROMPT = "Design a comparison dashboard with KPI cards, a sentiment summary, and partner highlights.";
const DEFAULT_SUBJECT = "Prototype comparison dashboard";
const DEFAULT_SLUG = "lovable-prototype-dashboard";

const REPORT_TYPES = [
  { label: "None", value: "none" },
  { label: "Comparison", value: "comparison" },
  { label: "Vendor", value: "vendor" },
  { label: "Technology", value: "technology" },
  { label: "Practice", value: "practice" },
];

export default function ThesysDesigner() {
  const { isAdmin } = useDashboardAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [slug, setSlug] = useState(DEFAULT_SLUG);
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [reportType, setReportType] = useState<string>(REPORT_TYPES[1]?.value ?? "none");
  const [tenantId, setTenantId] = useState("");
  const [c1Response, setC1Response] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);

  const runDisabled = useMemo(
    () => isLoading || prompt.trim().length === 0,
    [isLoading, prompt],
  );

  const publishDisabled = useMemo(() => {
    return (
      isPublishing ||
      !c1Response ||
      slug.trim().length === 0 ||
      subject.trim().length === 0
    );
  }, [c1Response, isPublishing, slug, subject]);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/home", { replace: true });
    }
  }, [isAdmin, navigate]);

  const handleRunPrompt = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const nextPrompt = prompt.trim();
      if (!nextPrompt) return;

      setIsLoading(true);
      setError(null);
      setPublishMessage(null);
      setPublishError(null);

      try {
        const response = await requestC1(nextPrompt);
        setC1Response(response);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load preview";
        setError(message);
        setC1Response(null);
      } finally {
        setIsLoading(false);
      }
    },
    [prompt],
  );

  const handlePublish = useCallback(
    async () => {
      const trimmedSlug = slug.trim();
      const trimmedSubject = subject.trim();

      if (!trimmedSlug || !trimmedSubject) {
        setPublishError("Slug and subject are required before publishing");
        return;
      }

      setIsPublishing(true);
      setPublishError(null);
      setPublishMessage(null);

      try {
        const result = await publishDesign({
          slug: trimmedSlug,
          subject: trimmedSubject,
          systemPromptOverride: prompt,
          tenantId: tenantId.trim() || undefined,
          reportType: reportType || undefined,
        });

        const version = typeof result.prompt_version === "string" ? result.prompt_version : undefined;
        const summaryParts = [
          "Design deployed via build function",
          version ? `prompt version ${version}` : null,
          result.cached ? "served from cache" : "fresh build",
        ].filter(Boolean);

        setPublishMessage(summaryParts.join(" — ") || "Design deployed successfully");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to publish design";
        setPublishError(message);
      } finally {
        setIsPublishing(false);
      }
    },
    [prompt, reportType, slug, subject, tenantId],
  );

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <Alert>
          <AlertTitle>Restricted area</AlertTitle>
          <AlertDescription>
            The prompt designer is limited to administrators. Use the standard report builder to create dashboards.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Prompt designer</h1>
          <p className="text-muted-foreground">
            Iterate on prompts with the GenUI SDK and push builds through the Supabase edge function without exposing the
            underlying automation.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Prompt</CardTitle>
                <CardDescription>
                  Describe the dashboard or report you want the analysis engine to assemble. Running the prompt fetches a new
                  layout.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={handleRunPrompt}>
                  <div className="space-y-2">
                    <Label htmlFor="designer-prompt">Prompt</Label>
                    <Textarea
                      id="designer-prompt"
                      value={prompt}
                      onChange={(event) => setPrompt(event.target.value)}
                      rows={6}
                      placeholder="Describe the layout, metrics, and narratives you need"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" disabled={runDisabled}>
                      {isLoading ? "Generating…" : "Preview layout"}
                    </Button>
                    {error && (
                      <span className="text-sm text-destructive">{error}</span>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Publish build</CardTitle>
                <CardDescription>
                  When you are happy with the preview, publish it through the Supabase build function to update the API.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="designer-slug">Slug</Label>
                  <Input
                    id="designer-slug"
                    value={slug}
                    onChange={(event) => setSlug(event.target.value)}
                    placeholder="unique-dashboard-slug"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designer-subject">Subject</Label>
                  <Input
                    id="designer-subject"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Internal name for the build"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="designer-tenant">Tenant ID (optional)</Label>
                    <Input
                      id="designer-tenant"
                      value={tenantId}
                      onChange={(event) => setTenantId(event.target.value)}
                      placeholder="UUID for tenant overrides"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="designer-report-type">Report type</Label>
                    <Select value={reportType} onValueChange={setReportType}>
                      <SelectTrigger id="designer-report-type">
                        <SelectValue placeholder="Select report type" />
                      </SelectTrigger>
                      <SelectContent>
                        {REPORT_TYPES.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  <Button onClick={handlePublish} disabled={publishDisabled}>
                    {isPublishing ? "Publishing…" : "Publish to API"}
                  </Button>
                  {publishError && (
                    <Alert variant="destructive">
                      <AlertTitle>Publish failed</AlertTitle>
                      <AlertDescription>{publishError}</AlertDescription>
                    </Alert>
                  )}
                  {publishMessage && (
                    <Alert>
                      <AlertTitle>Build queued</AlertTitle>
                      <AlertDescription>{publishMessage}</AlertDescription>
                    </Alert>
                  )}
                  {!c1Response && !publishError && !publishMessage && (
                    <p className="text-sm text-muted-foreground">
                      Run a prompt to preview the layout before publishing.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="min-h-[420px]">
            <CardHeader>
              <CardTitle>Live preview</CardTitle>
              <CardDescription>
                The preview uses the GenUI SDK to render the latest response produced by the analysis engine.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="min-h-[360px] rounded-md border bg-card p-4">
                {isLoading && (
                  <p className="text-sm text-muted-foreground">Loading preview…</p>
                )}
                {!isLoading && error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                {!isLoading && !error && c1Response && (
                  <GenUIRenderer c1Response={c1Response} />
                )}
                {!isLoading && !error && !c1Response && (
                  <p className="text-sm text-muted-foreground">
                    Submit a prompt to see the generated layout.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
