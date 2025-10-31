import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { cn } from "@/lib/utils";

interface SentimentQuote {
  quote: string;
  sentiment?: string;
  source?: string;
}

interface SkillDatum {
  name: string;
  score: number;
}

interface CostItem {
  label: string;
  amount: number;
  period?: string;
}

interface PartnerItem {
  name: string;
  offering?: string;
  category?: string;
  impact?: string;
  summary?: string;
  tier?: string;
  sponsored?: boolean;
  verified_level?: string;
  domain_verified?: boolean;
  badges?: string[];
  tags?: string[];
  tech_tags?: string[];
  matched_tags?: string[];
  updated_at?: string;
  last_active_at?: string;
  profile_url?: string;
  view_profile_url?: string;
  clinic_url?: string;
  book_clinic_url?: string;
  actions?: { label: string; href: string }[];
  score?: number;
  engagement_score?: number;
}

interface C1Sentiment {
  overall?: string;
  score?: number;
  quotes?: SentimentQuote[];
}

interface C1Costs {
  total_cost?: number;
  currency?: string;
  items?: CostItem[];
}

interface C1Partners {
  summary?: string;
  items?: PartnerItem[];
}

export interface C1ReportData {
  title?: string;
  summary?: string;
  sentiment?: C1Sentiment;
  sentiment_quotes?: SentimentQuote[];
  skills?: {
    radar?: SkillDatum[];
    items?: SkillDatum[];
  };
  costs?: C1Costs & { items?: CostItem[] };
  partners?: C1Partners & { items?: PartnerItem[] };
  metadata?: { ttl_seconds?: number } & Record<string, unknown>;
  [key: string]: unknown;
}

interface C1ComponentProps {
  data?: C1ReportData | null;
}

const DEFAULT_PARTNER_WEIGHTS = {
  tagMatch: 0.5,
  freshness: 0.3,
  engagement: 0.15,
  sponsored: 0.05,
};

const MS_IN_DAY = 86_400_000;
const FRESHNESS_WINDOW_DAYS = 90;

const toNumber = (value: unknown): number | undefined => {
  if (typeof value !== "number") return undefined;
  if (!Number.isFinite(value)) return undefined;
  return value;
};

const extractWeightConfig = (metadata: C1ReportData["metadata"]): typeof DEFAULT_PARTNER_WEIGHTS => {
  const base = { ...DEFAULT_PARTNER_WEIGHTS };
  if (!metadata || typeof metadata !== "object") {
    return base;
  }

  const candidate = (metadata as Record<string, unknown>).partner_weights ??
    (metadata as Record<string, unknown>).partnerWeighting ??
    (metadata as Record<string, unknown>).partner_weight_config;

  if (candidate && typeof candidate === "object") {
    const record = candidate as Record<string, unknown>;
    base.tagMatch = toNumber(record.tag_match_weight) ?? base.tagMatch;
    base.freshness = toNumber(record.freshness_weight) ?? base.freshness;
    base.engagement = toNumber(record.engagement_weight) ?? base.engagement;
    base.sponsored = toNumber(record.sponsored_weight) ?? base.sponsored;
  }

  return base;
};

const normalizeStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
      .filter((entry) => entry.length > 0);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }

  return [];
};

const extractInterestTags = (metadata: C1ReportData["metadata"]): string[] => {
  if (!metadata || typeof metadata !== "object") {
    return [];
  }

  const keys = [
    "interest_tags",
    "tags",
    "partner_tags",
    "audience_tags",
    "focus_tags",
    "report_tags",
  ];

  const collected = new Set<string>();
  for (const key of keys) {
    const values = normalizeStringArray((metadata as Record<string, unknown>)[key]);
    values.forEach((value) => collected.add(value.toLowerCase()));
  }

  return Array.from(collected);
};

const parseDateValue = (value: string | undefined): Date | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getPartnerTimestamp = (partner: PartnerItem): Date | null => {
  const updatedAt = parseDateValue(partner.updated_at);
  if (updatedAt) return updatedAt;
  const lastActive = parseDateValue(partner.last_active_at);
  return lastActive;
};

const isPartnerFresh = (partner: PartnerItem, now: Date): boolean => {
  const timestamp = getPartnerTimestamp(partner);
  if (!timestamp) return false;
  const diff = now.getTime() - timestamp.getTime();
  if (diff < 0) {
    return true;
  }
  return diff <= FRESHNESS_WINDOW_DAYS * MS_IN_DAY;
};

const isDomainVerified = (partner: PartnerItem): boolean => {
  if (partner.domain_verified === true) return true;
  if (partner.verified_level && ["domain_verified", "certified"].includes(partner.verified_level)) {
    return true;
  }
  if (Array.isArray(partner.badges)) {
    return partner.badges.some((badge) => badge.toLowerCase().includes("domain verified"));
  }
  return false;
};

const getPartnerTags = (partner: PartnerItem): string[] => {
  const tags = [
    ...normalizeStringArray(partner.tags),
    ...normalizeStringArray(partner.tech_tags),
  ];
  const deduped = new Set<string>();
  const result: string[] = [];
  tags.forEach((tag) => {
    const lowered = tag.toLowerCase();
    if (deduped.has(lowered)) return;
    deduped.add(lowered);
    result.push(tag);
  });
  return result;
};

const calculateFreshnessScore = (partner: PartnerItem, now: Date): number => {
  const timestamp = getPartnerTimestamp(partner);
  if (!timestamp) return 0;
  const diff = now.getTime() - timestamp.getTime();
  if (diff <= 0) return 1;
  const days = diff / MS_IN_DAY;
  if (days >= FRESHNESS_WINDOW_DAYS) return 0;
  const ratio = 1 - days / FRESHNESS_WINDOW_DAYS;
  return ratio < 0 ? 0 : ratio;
};

const clamp01 = (value: number): number => {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

const computePartnerScore = (
  partner: PartnerItem,
  {
    weights,
    matchedTagRatio,
    now,
  }: {
    weights: typeof DEFAULT_PARTNER_WEIGHTS;
    matchedTagRatio: number;
    now: Date;
  },
): number => {
  if (typeof partner.score === "number") {
    return partner.score;
  }

  const freshnessScore = calculateFreshnessScore(partner, now) * weights.freshness;
  const tagScore = clamp01(matchedTagRatio) * weights.tagMatch;
  const engagementScore = clamp01(Number(partner.engagement_score ?? 0)) * weights.engagement;
  const sponsoredScore = partner.sponsored ? weights.sponsored : 0;

  return freshnessScore + tagScore + engagementScore + sponsoredScore;
};

const deriveActionHref = (partner: PartnerItem, key: "profile" | "clinic"): string | undefined => {
  if (key === "profile") {
    return (
      partner.view_profile_url ||
      partner.profile_url ||
      partner.actions?.find((action) => action.label.toLowerCase().includes("profile"))?.href
    );
  }

  return (
    partner.book_clinic_url ||
    partner.clinic_url ||
    partner.actions?.find((action) => action.label.toLowerCase().includes("clinic"))?.href
  );
};

const preprocessPartners = (
  partners: PartnerItem[],
  metadata: C1ReportData["metadata"],
): PartnerItem[] => {
  if (!partners.length) return [];

  const now = new Date();
  const weights = extractWeightConfig(metadata);
  const interestTags = extractInterestTags(metadata);
  const interestSet = new Set(interestTags);

  return partners
    .map((partner) => {
      const partnerTags = getPartnerTags(partner);
      const matchedCount = partnerTags.filter((tag) => interestSet.has(tag.toLowerCase())).length;
      const hasTagRequirement = interestTags.length === 0 ? partnerTags.length > 0 : matchedCount > 0;
      const matchedTagRatio = interestTags.length === 0
        ? partnerTags.length > 0
          ? 1
          : 0
        : matchedCount / interestTags.length;

      const eligible =
        isDomainVerified(partner) &&
        isPartnerFresh(partner, now) &&
        hasTagRequirement;

      const score = computePartnerScore(partner, { weights, matchedTagRatio, now });

      return {
        partner,
        eligible,
        score,
      };
    })
    .filter((entry) => entry.eligible)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((entry) => ({ ...entry.partner, score: entry.score }));
};

export function C1Component({ data }: C1ComponentProps) {
  if (!data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Canvas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select or build a report to view the canvas.</p>
        </CardContent>
      </Card>
    );
  }

  const sentiment = data.sentiment || { overall: undefined, score: undefined, quotes: data.sentiment_quotes };
  const sentimentQuotes = sentiment.quotes || data.sentiment_quotes || [];
  const skillsRadar = data.skills?.radar || data.skills?.items || [];
  const costItemsData = data.costs?.items;
  const costItems = Array.isArray(costItemsData) ? costItemsData : [];
  const partnerItemsData = data.partners?.items;
  const partnerItems = Array.isArray(partnerItemsData) ? partnerItemsData : [];

  const preparedPartners = preprocessPartners(partnerItems, data.metadata);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{data.title || "Report Summary"}</span>
            {typeof sentiment?.score === "number" && (
              <Badge variant="secondary" className="text-sm">
                Sentiment Score: {sentiment.score.toFixed(2)}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{data.summary || "No summary provided."}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sentiment Quotes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {sentimentQuotes.length === 0 && (
              <p className="text-sm text-muted-foreground">No sentiment quotes available.</p>
            )}
            {sentimentQuotes.map((quote, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-4">
                <p className="text-sm leading-relaxed">“{quote.quote}”</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className={cn("capitalize", quote.sentiment === "negative" && "text-destructive", quote.sentiment === "positive" && "text-emerald-600 dark:text-emerald-400")}>{quote.sentiment || "neutral"}</span>
                  {quote.source && <span>{quote.source}</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Skills Radar</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {skillsRadar.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No skill data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={skillsRadar}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Tooltip formatter={(value: number) => (typeof value === "number" ? value.toFixed(1) : value)} />
                  <Radar dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.5} />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cost Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {typeof data.costs?.total_cost === "number" && (
              <div className="text-lg font-semibold">
                Total: {data.costs.currency || "$"}{data.costs.total_cost.toLocaleString()}
              </div>
            )}
            {costItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No cost data available.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Period</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {costItems.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.label}</TableCell>
                      <TableCell className="text-right">
                        {data.costs?.currency || "$"}
                        {item.amount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{item.period || ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Strategic Partners</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.partners?.summary && (
              <p className="text-sm text-muted-foreground">{data.partners.summary}</p>
            )}
            <Separator />
            {preparedPartners.length === 0 ? (
              <p className="text-sm text-muted-foreground">No eligible partner data available.</p>
            ) : (
              <div className="space-y-4">
                {preparedPartners.map((partner) => {
                  const profileHref = deriveActionHref(partner, "profile");
                  const clinicHref = deriveActionHref(partner, "clinic");
                  const partnerTags = getPartnerTags(partner);
                  const domainVerified = isDomainVerified(partner);

                  return (
                    <Card key={partner.name} className="border">
                      <CardHeader className="space-y-3 pb-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="font-semibold leading-tight">{partner.name}</p>
                            {partner.category && (
                              <p className="text-xs text-muted-foreground">{partner.category}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {partner.offering && <Badge variant="outline">{partner.offering}</Badge>}
                            {partner.tier && (
                              <Badge variant="secondary" className="uppercase">
                                {partner.tier}
                              </Badge>
                            )}
                            {partner.sponsored && <Badge variant="default">Sponsored</Badge>}
                            {domainVerified && <Badge variant="outline">Domain verified</Badge>}
                          </div>
                        </div>
                        {partner.summary && (
                          <p className="text-sm text-muted-foreground">{partner.summary}</p>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-3 pt-0 text-sm">
                        {partner.impact && (
                          <p className="text-muted-foreground">{partner.impact}</p>
                        )}
                        {partnerTags.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {partnerTags.map((tag) => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </CardContent>
                      {(profileHref || clinicHref) && (
                        <CardFooter className="flex flex-wrap gap-2 pt-0">
                          {profileHref && (
                            <Button asChild variant="outline" size="sm">
                              <a href={profileHref} target="_blank" rel="noreferrer">
                                View profile
                              </a>
                            </Button>
                          )}
                          {clinicHref && (
                            <Button asChild size="sm">
                              <a href={clinicHref} target="_blank" rel="noreferrer">
                                Book clinic
                              </a>
                            </Button>
                          )}
                        </CardFooter>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default C1Component;
