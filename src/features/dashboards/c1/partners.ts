import { C1ReportData, type PartnerItem } from "./types";

export const DEFAULT_PARTNER_WEIGHTS = {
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

export const normalizeStringArray = (value: unknown): string[] => {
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

export const extractWeightConfig = (
  metadata: C1ReportData["metadata"],
): typeof DEFAULT_PARTNER_WEIGHTS => {
  const base = { ...DEFAULT_PARTNER_WEIGHTS };
  if (!metadata || typeof metadata !== "object") {
    return base;
  }

  const record = metadata as Record<string, unknown>;
  const candidate =
    record.partner_weights ??
    record.partnerWeighting ??
    record.partner_weight_config;

  if (candidate && typeof candidate === "object") {
    const weights = candidate as Record<string, unknown>;
    base.tagMatch = toNumber(weights.tag_match_weight) ?? base.tagMatch;
    base.freshness = toNumber(weights.freshness_weight) ?? base.freshness;
    base.engagement = toNumber(weights.engagement_weight) ?? base.engagement;
    base.sponsored = toNumber(weights.sponsored_weight) ?? base.sponsored;
  }

  return base;
};

export const extractInterestTags = (metadata: C1ReportData["metadata"]): string[] => {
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

export const isPartnerFresh = (partner: PartnerItem, now: Date): boolean => {
  const timestamp = getPartnerTimestamp(partner);
  if (!timestamp) return false;
  const diff = now.getTime() - timestamp.getTime();
  if (diff < 0) {
    return true;
  }
  return diff <= FRESHNESS_WINDOW_DAYS * MS_IN_DAY;
};

export const isDomainVerified = (partner: PartnerItem): boolean => {
  if (partner.domain_verified === true) return true;
  if (partner.verified_level && ["domain_verified", "certified"].includes(partner.verified_level)) {
    return true;
  }
  if (Array.isArray(partner.badges)) {
    return partner.badges.some((badge) => badge.toLowerCase().includes("domain verified"));
  }
  return false;
};

export const getPartnerTags = (partner: PartnerItem): string[] => {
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

const clamp01 = (value: number): number => {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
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

export const computePartnerScore = (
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

export const deriveActionHref = (partner: PartnerItem, key: "profile" | "clinic"): string | undefined => {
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

export const preprocessPartners = (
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
      const matchedTagRatio =
        interestTags.length === 0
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
