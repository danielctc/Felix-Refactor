export interface SentimentQuote {
  quote: string;
  sentiment?: string;
  source?: string;
}

export interface SkillDatum {
  name: string;
  score: number;
}

export interface CostItem {
  label: string;
  amount: number;
  period?: string;
}

export interface PartnerAction {
  label: string;
  href: string;
}

export interface PartnerItem {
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
  actions?: PartnerAction[];
  score?: number;
  engagement_score?: number;
}

export interface C1Sentiment {
  overall?: string;
  score?: number;
  quotes?: SentimentQuote[];
}

export interface C1Costs {
  total_cost?: number;
  currency?: string;
  items?: CostItem[];
}

export interface C1Partners {
  summary?: string;
  items?: PartnerItem[];
}

export interface DemoEvidenceItem {
  summary: string;
  source: string;
  permalink: string;
  last_verified: string;
}

export interface DemoAvailability {
  available: boolean;
  format?: string;
  access_steps: string;
  contact?: string;
  evidence: DemoEvidenceItem[];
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
  demo_availability?: DemoAvailability;
  metadata?: { ttl_seconds?: number } & Record<string, unknown>;
  [key: string]: unknown;
}

export interface PartnerListProps {
  partners: PartnerItem[];
  summary?: string;
}

export interface ReportSummaryProps {
  title?: string;
  summary?: string;
  sentimentScore?: number;
}

export interface SentimentQuotesProps {
  quotes: SentimentQuote[];
}

export interface SkillsRadarProps {
  data: SkillDatum[];
}

export interface CostBreakdownProps {
  items: CostItem[];
  total?: number;
  currency?: string;
}

export interface DemoAvailabilityCardProps {
  data?: DemoAvailability;
}

export interface RiskAndRemedySummary {
  kev_cve?: {
    kev_total?: number;
    kev_open?: number;
    kev_closed?: number;
    cve_total?: number;
    items?: Array<{
      id: string;
      kev?: boolean;
      status?: string;
      note?: string;
      source_id?: string;
    }>;
  };
  response_metrics?: {
    mttr_hours?: number;
    mttr_days?: number;
    last_update?: string;
    note?: string;
  };
  owned_links?: Array<{
    url: string;
    label?: string;
    source_id?: string;
  }>;
  highlights?: Array<{
    id?: string;
    severity?: string;
    note?: string;
    status?: string;
    source_id?: string;
  }>;
  policy?: {
    kev_mttr_days?: number;
  };
  checks?: {
    open_kev?: number;
  };
}

