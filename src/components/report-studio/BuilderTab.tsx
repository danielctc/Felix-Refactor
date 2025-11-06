import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Sparkles, Target, Wand2, Settings, FileCode, History, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { useReportTypes } from "@/features/report-types";
import { useControlFrames, type ControlFrameTemplate } from "@/features/control-frames";
import {
  DEFAULT_REPORT_BRIEF_STATE,
  buildDescriptiveSlug,
  buildPayloadPreview,
  composeSubjectFromBrief,
  type ReportBriefState,
} from "@/features/reports/report-brief";
import {
  useContextBundles,
  useCreateContextBundle,
  type ContextBundleRow,
} from "@/features/reports/context-bundles";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useReports } from "@/features/reports";
import type { Tables } from "@/integrations/supabase/types";

interface BuilderTabProps {
  onReportGenerated?: (report: Tables<"report">) => void;
}

const SENTIMENT_PLATFORMS = ["news", "social", "forums", "reviews"] as const;

type SentimentPlatform = typeof SENTIMENT_PLATFORMS[number];

const formatDate = (value: string | null) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString();
};

const toContextPayload = (bundles: ContextBundleRow[], selectedIds: string[]) =>
  selectedIds
    .map((id) => bundles.find((bundle) => bundle.id === id))
    .filter((bundle): bundle is ContextBundleRow => Boolean(bundle))
    .map((bundle) => ({
      id: bundle.id,
      title: bundle.title,
      source_url: bundle.source_url,
      excerpt: bundle.excerpt,
      captured_at: bundle.captured_at,
      tags: bundle.tags,
      metadata: (bundle.metadata as Record<string, unknown>) ?? {},
    }));

const deriveSummaryFromContent = (content: unknown) => {
  if (!content || typeof content !== "object") return null;
  const summary = (content as Record<string, unknown>).summary;
  if (typeof summary === "string" && summary.trim().length > 0) {
    return summary.trim();
  }
  return null;
};

export function BuilderTab({ onReportGenerated }: BuilderTabProps) {
  const { toast } = useToast();
  const { buildReport, isBuilding, reportData } = useReportBuilder();
  const { data: reportTypes, isLoading: isLoadingTypes } = useReportTypes();
  const { data: contextBundles = [], isPending: isLoadingBundles, refetch: refetchBundles } = useContextBundles();
  const { mutateAsync: createContextBundle, isPending: isCreatingBundle } = useCreateContextBundle();
  const { data: cachedReports = [], isPending: isLoadingReports, refetch: refetchReports } = useReports();
  const { data: controlFrames = [], isPending: isLoadingControlFrames } = useControlFrames();

  const [title, setTitle] = useState("");
  const [reportType, setReportType] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [brief, setBrief] = useState<ReportBriefState>(DEFAULT_REPORT_BRIEF_STATE);
  const [manualSubject, setManualSubject] = useState("");
  const [allowManualSubject, setAllowManualSubject] = useState(false);
  const [selectedBundleIds, setSelectedBundleIds] = useState<string[]>([]);
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [competitorWeight, setCompetitorWeight] = useState([40]);
  const [sentimentLookback, setSentimentLookback] = useState(30);
  const [sentimentPlatforms, setSentimentPlatforms] = useState<SentimentPlatform[]>(["news"]);
  const [highlightNegatives, setHighlightNegatives] = useState(true);
  const [comparisonInput, setComparisonInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("c1/anthropic/claude-sonnet-4/v-20250930");
  const [selectedControlFrameId, setSelectedControlFrameId] = useState<string | null>(null);

  const [newBundleTitle, setNewBundleTitle] = useState("");
  const [newBundleUrl, setNewBundleUrl] = useState("");
  const [newBundleExcerpt, setNewBundleExcerpt] = useState("");
  const [newBundleTags, setNewBundleTags] = useState("");
  const [newBundleCapturedAt, setNewBundleCapturedAt] = useState("");

  const composedSubject = useMemo(() => composeSubjectFromBrief(brief), [brief]);
  const finalSubject = allowManualSubject && manualSubject.trim().length > 0 ? manualSubject : composedSubject;

  useEffect(() => {
    if (controlFrames.length === 0) return;

    setSelectedControlFrameId((current) => {
      if (current && controlFrames.some((frame) => frame.id === current)) {
        return current;
      }

      // Use the first available control frame as default
      const preferred = controlFrames[0];

      return preferred?.id ?? current;
    });
  }, [controlFrames]);

  const selectedControlFrame = useMemo<ControlFrameTemplate | null>(
    () => controlFrames.find((frame) => frame.id === selectedControlFrameId) ?? null,
    [controlFrames, selectedControlFrameId],
  );

  const hasControlFrameSelection = controlFrames.length === 0 || Boolean(selectedControlFrameId);

  const autoSlug = useMemo(
    () =>
      buildDescriptiveSlug({
        title,
        audience: brief.audience,
        timeframe: brief.timeframe,
        reportType,
        language: brief.language,
        comparisonTargets: brief.comparisonTargets,
      }),
    [brief.audience, brief.comparisonTargets, brief.language, brief.timeframe, reportType, title],
  );

  useEffect(() => {
    if (!slugManuallyEdited) {
      setSlug(autoSlug);
    }
  }, [autoSlug, slugManuallyEdited]);

  const comparisonWeights = useMemo(() => {
    const competitor = competitorWeight[0] / 100;
    const primary = 1 - competitor;
    return {
      primary,
      competitors: competitor,
    };
  }, [competitorWeight]);

  const sentimentOptions = useMemo(() => ({
    lookback_days: sentimentLookback,
    platforms: sentimentPlatforms,
    highlight_negative: highlightNegatives,
  }), [highlightNegatives, sentimentLookback, sentimentPlatforms]);

  const contextPayload = useMemo(
    () => toContextPayload(contextBundles, selectedBundleIds),
    [contextBundles, selectedBundleIds],
  );

  const payloadPreview = useMemo(
    () =>
      buildPayloadPreview({
        slug,
        subject: finalSubject,
        reportType: reportType || undefined,
        contextBundleIds: selectedBundleIds,
        comparisonWeights,
        sentimentOptions,
        systemPrompt: systemPrompt || undefined,
        controlFrameId: selectedControlFrameId ?? undefined,
      }),
    [
      comparisonWeights,
      finalSubject,
      reportType,
      selectedBundleIds,
      sentimentOptions,
      slug,
      systemPrompt,
      selectedControlFrameId,
    ],
  );

  const derivedBrief = useMemo(
    () => ({
      fields: brief,
      manualSubject: allowManualSubject ? manualSubject : null,
      payload: payloadPreview,
      comparisonWeights,
      sentimentOptions,
      contextBundleIds: selectedBundleIds,
      controlFrame: selectedControlFrame
        ? { id: selectedControlFrame.id, name: selectedControlFrame.name }
        : null,
    }),
    [
      allowManualSubject,
      brief,
      manualSubject,
      payloadPreview,
      comparisonWeights,
      sentimentOptions,
      selectedBundleIds,
      selectedControlFrame,
    ],
  );

  const handleBundleToggle = (bundleId: string) => {
    setSelectedBundleIds((prev) =>
      prev.includes(bundleId) ? prev.filter((id) => id !== bundleId) : [...prev, bundleId],
    );
  };

  const handleCreateBundle = async () => {
    if (!newBundleTitle.trim()) {
      toast({
        title: "Bundle title required",
        description: "Add a descriptive title before saving the context bundle.",
        variant: "destructive",
      });
      return;
    }

    try {
      const tags = newBundleTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const bundle = await createContextBundle({
        title: newBundleTitle.trim(),
        source_url: newBundleUrl.trim() || null,
        excerpt: newBundleExcerpt.trim() || null,
        tags: tags.length > 0 ? tags : null,
        captured_at: newBundleCapturedAt || null,
      });

      setNewBundleTitle("");
      setNewBundleUrl("");
      setNewBundleExcerpt("");
      setNewBundleTags("");
      setNewBundleCapturedAt("");

      setSelectedBundleIds((prev) => [...prev, bundle.id]);
      void refetchBundles();
      toast({
        title: "Context bundle saved",
        description: "The evidence bundle is now available for future reports.",
      });
    } catch (error) {
      console.error("Failed to create context bundle", error);
      toast({
        title: "Unable to save bundle",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  const canGenerate =
    !isBuilding &&
    title.trim().length > 0 &&
    finalSubject.trim().length > 0 &&
    slug.trim().length > 0 &&
    hasControlFrameSelection;

  const handleBuild = async () => {
    if (!canGenerate) return;

    if (!hasControlFrameSelection) {
      toast({
        title: "Select a control frame",
        description: "Choose a control frame before building the report.",
        variant: "destructive",
      });
      return;
    }

    try {
      const report = await buildReport({
        title: title.trim(),
        slug: slug.trim(),
        subject: finalSubject.trim(),
        reportType: reportType || undefined,
        context: contextPayload,
        systemPrompt: systemPrompt || undefined,
        comparisonWeights,
        sentimentOptions,
        brief: derivedBrief,
        audience: brief.audience || undefined,
        goal: brief.objective || undefined,
        tone: brief.tone || undefined,
        timeframe: brief.timeframe || undefined,
        language: brief.language || undefined,
        comparisonTargets: brief.comparisonTargets,
        contextBundleIds: selectedBundleIds,
        model: selectedModel,
        controlFrameId: selectedControlFrameId ?? undefined,
      });

      if (report && onReportGenerated) {
        onReportGenerated(report);
      }
    } catch (error) {
      // Toast handled in hook
    }
  };

  const handleAddComparisonTarget = (value: string) => {
    const next = value.trim();
    if (!next) return;
    setBrief((prev) => ({
      ...prev,
      comparisonTargets: Array.from(new Set([...prev.comparisonTargets, next])),
    }));
    setComparisonInput("");
  };

  const handleRemoveComparisonTarget = (target: string) => {
    setBrief((prev) => ({
      ...prev,
      comparisonTargets: prev.comparisonTargets.filter((item) => item !== target),
    }));
  };

  const displayedReports = useMemo(() => cachedReports.slice(0, 12), [cachedReports]);

  return (
    <div className="space-y-6">
      <Accordion type="multiple" defaultValue={["brief", "config"]} className="space-y-4">
        {/* Brief Section */}
        <AccordionItem value="brief" className="border rounded-lg">
          <Card className="border-0">
            <AccordionTrigger className="px-6 hover:no-underline">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Sparkles className="h-4 w-4" /> Guided Report Brief
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="space-y-4 pt-0">
            <div className="space-y-2">
              <Label htmlFor="title">Report title</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Acme Cloud platform adoption"
                disabled={isBuilding}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="entity">Primary entity</Label>
                <Input
                  id="entity"
                  value={brief.entity}
                  onChange={(event) => setBrief((prev) => ({ ...prev, entity: event.target.value }))}
                  placeholder="Acme Cloud"
                  disabled={isBuilding}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="objective">Goal / focus</Label>
                <Input
                  id="objective"
                  value={brief.objective}
                  onChange={(event) => setBrief((prev) => ({ ...prev, objective: event.target.value }))}
                  placeholder="Highlight adoption accelerators"
                  disabled={isBuilding}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="audience">Audience</Label>
                <Input
                  id="audience"
                  value={brief.audience}
                  onChange={(event) => setBrief((prev) => ({ ...prev, audience: event.target.value }))}
                  placeholder="Executive stakeholders"
                  disabled={isBuilding}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timeframe">Timeframe</Label>
                <Input
                  id="timeframe"
                  value={brief.timeframe}
                  onChange={(event) => setBrief((prev) => ({ ...prev, timeframe: event.target.value }))}
                  placeholder="Q2 2025"
                  disabled={isBuilding}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tone">Tone</Label>
                <Input
                  id="tone"
                  value={brief.tone}
                  onChange={(event) => setBrief((prev) => ({ ...prev, tone: event.target.value }))}
                  placeholder="Balanced"
                  disabled={isBuilding}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Input
                  id="language"
                  value={brief.language}
                  onChange={(event) => setBrief((prev) => ({ ...prev, language: event.target.value }))}
                  placeholder="English"
                  disabled={isBuilding}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="questions">Key questions</Label>
              <Textarea
                id="questions"
                value={brief.keyQuestions}
                onChange={(event) => setBrief((prev) => ({ ...prev, keyQuestions: event.target.value }))}
                placeholder="Where are we gaining market share?"
                rows={2}
                disabled={isBuilding}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="additional">Additional context</Label>
              <Textarea
                id="additional"
                value={brief.additionalContext}
                onChange={(event) => setBrief((prev) => ({ ...prev, additionalContext: event.target.value }))}
                placeholder="Prioritize customer sentiment from EMEA."
                rows={2}
                disabled={isBuilding}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comparisonTarget">Comparison targets</Label>
              <div className="flex gap-2">
                <Input
                  id="comparisonTarget"
                  placeholder="Add a competitor"
                  value={comparisonInput}
                  onChange={(event) => setComparisonInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddComparisonTarget(comparisonInput);
                    }
                  }}
                  disabled={isBuilding}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleAddComparisonTarget(comparisonInput)}
                  disabled={isBuilding}
                >
                  Add
                </Button>
              </div>
              {brief.comparisonTargets.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {brief.comparisonTargets.map((target) => (
                    <Badge key={target} variant="secondary" className="gap-1">
                      {target}
                      <button
                        type="button"
                        className="ml-1 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => handleRemoveComparisonTarget(target)}
                        aria-label={`Remove ${target}`}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3 text-sm">
              <div>
                <div className="font-medium">Generated subject preview</div>
                <div className="text-muted-foreground">This is the prompt sent to Thesys.</div>
              </div>
              <Switch
                checked={allowManualSubject}
                onCheckedChange={(checked) => setAllowManualSubject(checked)}
                aria-label="Enable manual subject editing"
              />
            </div>

            <Textarea
              value={allowManualSubject ? manualSubject : finalSubject}
              onChange={(event) => setManualSubject(event.target.value)}
              disabled={!allowManualSubject || isBuilding}
              rows={4}
            />
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>

        {/* Context Bundles Section */}
        <AccordionItem value="context" className="border rounded-lg">
          <Card className="border-0">
            <AccordionTrigger className="px-6 hover:no-underline">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Target className="h-4 w-4" /> Context Bundles
                {selectedBundleIds.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {selectedBundleIds.length}
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="space-y-4 pt-0">
            {isLoadingBundles ? (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading bundles
              </div>
            ) : contextBundles.length === 0 ? (
              <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                No saved context bundles yet. Add your first bundle below to seed reusable evidence.
              </div>
            ) : (
              <ScrollArea className="h-48 pr-4">
                <div className="space-y-3">
                  {contextBundles.map((bundle) => (
                    <label
                      key={bundle.id}
                      className="flex cursor-pointer gap-3 rounded-lg border bg-background p-3 text-left transition hover:border-primary/50"
                    >
                      <Checkbox
                        checked={selectedBundleIds.includes(bundle.id)}
                        onCheckedChange={() => handleBundleToggle(bundle.id)}
                        aria-label={`Toggle ${bundle.title}`}
                      />
                      <div className="space-y-1">
                        <div className="text-sm font-medium">{bundle.title}</div>
                        {bundle.excerpt && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">{bundle.excerpt}</p>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          {(() => {
                            if (!bundle.source_url) return null;
                            try {
                              return <span>{new URL(bundle.source_url).hostname}</span>;
                            } catch (error) {
                              console.warn("Invalid bundle URL", error);
                              return <span>Invalid URL</span>;
                            }
                          })()}
                          <span>Captured {formatDate(bundle.captured_at)}</span>
                          {(bundle.tags ?? []).map((tag) => (
                            <Badge key={tag} variant="outline" className="text-[10px]">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            )}

            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Save new bundle</div>
                  <div className="text-xs text-muted-foreground">Bundles are scoped to your tenant by default.</div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCreateBundle}
                  disabled={isCreatingBundle || isBuilding}
                >
                  {isCreatingBundle ? (
                    <>
                      <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> Saving
                    </>
                  ) : (
                    <>
                      <Plus className="mr-1.5 h-3.5 w-3.5" /> Save
                    </>
                  )}
                </Button>
              </div>
              <Input
                placeholder="Bundle title"
                value={newBundleTitle}
                onChange={(event) => setNewBundleTitle(event.target.value)}
                disabled={isCreatingBundle || isBuilding}
              />
              <Input
                placeholder="Source URL"
                value={newBundleUrl}
                onChange={(event) => setNewBundleUrl(event.target.value)}
                disabled={isCreatingBundle || isBuilding}
              />
              <Textarea
                placeholder="Key excerpt"
                value={newBundleExcerpt}
                onChange={(event) => setNewBundleExcerpt(event.target.value)}
                rows={2}
                disabled={isCreatingBundle || isBuilding}
              />
              <Input
                placeholder="Tags (comma separated)"
                value={newBundleTags}
                onChange={(event) => setNewBundleTags(event.target.value)}
                disabled={isCreatingBundle || isBuilding}
              />
              <Input
                placeholder="Captured at (YYYY-MM-DD)"
                value={newBundleCapturedAt}
                onChange={(event) => setNewBundleCapturedAt(event.target.value)}
                disabled={isCreatingBundle || isBuilding}
              />
            </div>
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>

        {/* Configuration Section */}
        <AccordionItem value="config" className="border rounded-lg">
          <Card className="border-0">
            <AccordionTrigger className="px-6 hover:no-underline">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Settings className="h-4 w-4" /> Report Configuration
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="space-y-4 pt-0">
                <div className="space-y-2">
                  <Label htmlFor="model" className="flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    AI Model
                  </Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel} disabled={isBuilding}>
                    <SelectTrigger id="model">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-background">
                      <SelectItem value="c1/anthropic/claude-sonnet-4/v-20250930">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">Claude Sonnet 4 (Recommended)</span>
                          <span className="text-xs text-muted-foreground">180K input / 64K output - Fast & reliable</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="c1/openai/gpt-5/v-20250930">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">GPT-5</span>
                          <span className="text-xs text-muted-foreground">380K input / 128K output - Large context</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="c1-exp/openai/gpt-4.1/v-20250617">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">GPT-4.1 (Experimental)</span>
                          <span className="text-xs text-muted-foreground">1M input / 32K output - Largest context</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="c1-exp/anthropic/claude-3.5-haiku/v-20250709">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">Claude 3.5 Haiku (Experimental)</span>
                          <span className="text-xs text-muted-foreground">180K input / 8K output - Budget option</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Choose based on your needs: Claude for balanced performance, GPT-5 for larger context, GPT-4.1 for experimental features.
                  </p>
                </div>
            <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
              <div className="space-y-2">
                <Label htmlFor="slug">Report slug</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(event) => {
                    setSlug(event.target.value);
                    setSlugManuallyEdited(true);
                  }}
                  disabled={isBuilding}
                  placeholder="acme-cloud-adoption-q2-2025"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSlug(autoSlug);
                  setSlugManuallyEdited(false);
                }}
                disabled={isBuilding || (!slugManuallyEdited && slug === autoSlug)}
              >
                <RefreshCw className="mr-2 h-4 w-4" /> Reset
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reportType">Report type</Label>
              <Select
                value={reportType || undefined}
                onValueChange={(value) => setReportType(value)}
                disabled={isBuilding || isLoadingTypes}
              >
                <SelectTrigger id="reportType">
                  <SelectValue placeholder="Select a report type" />
                </SelectTrigger>
                <SelectContent className="bg-background">
                  {reportTypes?.map((type) => (
                    <SelectItem key={type.id} value={type.name}>
                      {type.name} — {type.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>Comparison weighting</Label>
              <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
                <Slider
                  value={competitorWeight}
                  min={0}
                  max={100}
                  step={5}
                  onValueChange={setCompetitorWeight}
                  disabled={isBuilding}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Primary focus {(100 - competitorWeight[0]).toFixed(0)}%</span>
                  <span>Competitor emphasis {competitorWeight[0].toFixed(0)}%</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Sentiment options</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="lookback" className="text-xs uppercase tracking-wide text-muted-foreground">
                    Lookback (days)
                  </Label>
                  <Input
                    id="lookback"
                    type="number"
                    min={7}
                    max={365}
                    value={sentimentLookback}
                    onChange={(event) => setSentimentLookback(Number(event.target.value) || 0)}
                    disabled={isBuilding}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="highlightNegatives" className="text-xs uppercase tracking-wide text-muted-foreground">Highlight negatives</Label>
                  <Switch
                    id="highlightNegatives"
                    checked={highlightNegatives}
                    onCheckedChange={(checked) => setHighlightNegatives(checked)}
                    disabled={isBuilding}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Platforms</Label>
                <div className="flex flex-wrap gap-3">
                  {SENTIMENT_PLATFORMS.map((platform) => (
                    <label key={platform} htmlFor={`platform-${platform}`} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        id={`platform-${platform}`}
                        checked={sentimentPlatforms.includes(platform)}
                        onCheckedChange={() =>
                          setSentimentPlatforms((prev) =>
                            prev.includes(platform)
                              ? prev.filter((item) => item !== platform)
                              : [...prev, platform],
                          )
                        }
                        disabled={isBuilding}
                      />
                      <span className="capitalize">{platform}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="controlFrame">Control frame</Label>
                <Select
                  value={selectedControlFrameId ?? ""}
                  onValueChange={(value) => setSelectedControlFrameId(value)}
                  disabled={isBuilding || isLoadingControlFrames}
                >
                  <SelectTrigger id="controlFrame">
                    <SelectValue
                      placeholder={
                        isLoadingControlFrames ? "Loading control frames" : "Select control frame"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {controlFrames.map((frame) => (
                      <SelectItem key={frame.id} value={frame.id}>
                        {frame.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedControlFrame?.description ? (
                  <p className="text-xs text-muted-foreground">
                    {selectedControlFrame.description}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="systemPrompt">System prompt override</Label>
                <Select
                  onValueChange={(template) => {
                    if (template === "executive") {
                      setSystemPrompt("Structure the report with:\n1. Executive Summary (Text + key metrics)\n2. Strategic Overview (BarChart showing trends)\n3. Key Findings (Grid of Cards with insights)\n4. Recommendations (Steps component)\n5. Next Actions (Button triggers)");
                    } else if (template === "analytical") {
                      setSystemPrompt("Structure the report with:\n1. Overview (Heading + Paragraph)\n2. Data Analysis (LineChart + BarChart side by side in Grid)\n3. Sentiment Analysis (RadarChart + quote cards)\n4. Detailed Breakdown (Table or ListBlock)\n5. Appendix (CodeBlock with raw data)");
                    } else if (template === "visual") {
                      setSystemPrompt("Structure the report with:\n1. Hero Heading with key metric\n2. RadialChart showing progress\n3. Three-column Grid with PieChart, BarChart, MiniChart\n4. Image gallery with captions\n5. Interactive FollowupBlock for drill-down");
                    }
                  }}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Load template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="executive">Executive Template</SelectItem>
                    <SelectItem value="analytical">Analytical Template</SelectItem>
                    <SelectItem value="visual">Visual Dashboard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                id="systemPrompt"
                value={systemPrompt}
                onChange={(event) => setSystemPrompt(event.target.value)}
                placeholder="You are a cloud architecture expert. Structure the report with specific Thesys components like: Heading, Text, BarChart, Grid, etc."
                rows={6}
                disabled={isBuilding}
              />
              <p className="text-xs text-muted-foreground">
                Specify the structure using Thesys component names: Text, Heading, BarChart, LineChart, PieChart, RadarChart, RadialChart, Grid, ListBlock, Steps, Image, Button, etc.
              </p>
            </div>
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>

        {/* Debug Section */}
        <AccordionItem value="debug" className="border rounded-lg">
          <Card className="border-0">
            <AccordionTrigger className="px-6 hover:no-underline">
              <div className="flex items-center gap-2 text-base font-semibold">
                <FileCode className="h-4 w-4" /> Debug & Payload
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="space-y-6 pt-0">
                <div>
                  <h4 className="text-sm font-semibold mb-2">Payload Preview</h4>
                  <p className="text-xs text-muted-foreground mb-3">Inspect the payload sent to the build function.</p>
                  <pre className="max-h-64 overflow-auto rounded-lg bg-muted p-4 text-xs">
                    {JSON.stringify(payloadPreview, null, 2)}
                  </pre>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-2">Latest API Response</h4>
                  <p className="text-xs text-muted-foreground mb-3">Cached response metadata from the most recent build.</p>
                  {isBuilding ? (
                    <div className="flex items-center justify-center py-10 text-muted-foreground">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Awaiting response
                    </div>
                  ) : reportData ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                        <span>Slug {reportData.slug}</span>
                        <span>
                          Updated {reportData.updated_at ? new Date(reportData.updated_at).toLocaleString() : "just now"}
                        </span>
                      </div>
                      {deriveSummaryFromContent(reportData.content) && (
                        <p className="rounded-lg bg-muted/50 p-3 text-sm">
                          {deriveSummaryFromContent(reportData.content)}
                        </p>
                      )}
                      <pre
                        data-testid="latest-api-response"
                        className="max-h-64 overflow-auto rounded-lg bg-muted p-4 text-xs"
                      >
                        {JSON.stringify(reportData.content, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="py-10 text-center text-sm text-muted-foreground">
                      Generate a report to see the structured response payload here.
                    </div>
                  )}
                </div>
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>

        {/* Previous Reports Section */}
        <AccordionItem value="history" className="border rounded-lg">
          <Card className="border-0">
            <AccordionTrigger className="px-6 hover:no-underline">
              <div className="flex items-center gap-2 text-base font-semibold">
                <History className="h-4 w-4" /> Previous Reports
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">Click any card to load it in the preview tab.</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetchReports()}
                    disabled={isLoadingReports}
                  >
                    {isLoadingReports ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-2 h-3.5 w-3.5" />}Reload
                  </Button>
                </div>
                {isLoadingReports ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading reports
                  </div>
                ) : displayedReports.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No reports yet—your builds will appear here for quick reloading.
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {displayedReports.map((report) => (
                      <button
                        key={report.id}
                        type="button"
                        onClick={() => {
                          if (onReportGenerated) {
                            onReportGenerated(report as Tables<"report">);
                          }
                        }}
                        className="group rounded-xl border bg-gradient-to-br from-muted/60 to-muted p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold leading-tight">
                              {report.title ?? report.subject ?? report.slug}
                            </div>
                            <div className="text-xs text-muted-foreground">{report.slug}</div>
                          </div>
                          {report.report_type && (
                            <Badge variant="secondary" className="capitalize">
                              {report.report_type}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                          <div>Updated {report.updated_at ? formatDate(report.updated_at) : formatDate(report.created_at)}</div>
                          {report.summary && <div className="line-clamp-2">{report.summary}</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </AccordionContent>
          </Card>
        </AccordionItem>
      </Accordion>

      {/* Floating Action Button */}
      <div className="sticky bottom-6 z-10 flex justify-center">
        <Button 
          onClick={handleBuild} 
          disabled={!canGenerate} 
          size="lg"
          className="shadow-lg"
        >
          {isBuilding ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating report
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-4 w-4" /> Generate report
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
