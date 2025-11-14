import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, Users } from "lucide-react";
import { CostBreakdownCard } from "@/components/report-studio/CostBreakdownCard";
import { ReportSummaryCard } from "@/components/report-studio/ReportSummaryCard";
import { SkillsRadarCard } from "@/components/report-studio/SkillsRadarCard";
import { DemoAvailabilityCard } from "@/features/dashboards/c1/components/DemoAvailabilityCard";
import { PartnersCard } from "@/features/dashboards/c1/components/PartnersCard";
import { SentimentQuotesCard } from "@/features/dashboards/c1/components/SentimentQuotesCard";
import { SecurityResponseCard } from "@/features/dashboards/c1/components/SecurityResponseCard";
import { preprocessPartners } from "@/features/dashboards/c1/partners";
import type { C1ReportData, RiskAndRemedySummary } from "@/features/dashboards/c1/types";
import { useAppSettings } from "@/components/useAppSettings";

interface C1ComponentProps {
  data?: C1ReportData | null;
  featuredType?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isOptionalNumber(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === "number" && Number.isFinite(value));
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === "boolean";
}

function isRiskAndRemedySummary(value: unknown): value is RiskAndRemedySummary {
  if (!isRecord(value)) {
    return false;
  }

  const { kev_cve, response_metrics, owned_links, highlights, policy, checks } = value;

  if (kev_cve !== undefined) {
    if (!isRecord(kev_cve)) {
      return false;
    }

    const kevRecord = kev_cve as Record<string, unknown>;
    const { kev_total, kev_open, kev_closed, cve_total, items } = kevRecord;

    if (![kev_total, kev_open, kev_closed, cve_total].every(isOptionalNumber)) {
      return false;
    }

    if (items !== undefined) {
      if (!Array.isArray(items)) {
        return false;
      }

      const kevItemsValid = items.every((item) => {
        if (!isRecord(item)) {
          return false;
        }

        const itemRecord = item as Record<string, unknown>;
        const { id, kev, status, note, source_id } = itemRecord;

        return (
          typeof id === "string" &&
          isOptionalBoolean(kev) &&
          isOptionalString(status) &&
          isOptionalString(note) &&
          isOptionalString(source_id)
        );
      });

      if (!kevItemsValid) {
        return false;
      }
    }
  }

  if (response_metrics !== undefined) {
    if (!isRecord(response_metrics)) {
      return false;
    }

    const metricsRecord = response_metrics as Record<string, unknown>;
    const { mttr_hours, mttr_days, last_update, note } = metricsRecord;

    if (!isOptionalNumber(mttr_hours) || !isOptionalNumber(mttr_days)) {
      return false;
    }

    if (!isOptionalString(last_update) || !isOptionalString(note)) {
      return false;
    }
  }

  if (owned_links !== undefined) {
    if (!Array.isArray(owned_links)) {
      return false;
    }

    const linksValid = owned_links.every((link) => {
      if (!isRecord(link)) {
        return false;
      }

      const linkRecord = link as Record<string, unknown>;
      const { url, label, source_id } = linkRecord;

      return typeof url === "string" && isOptionalString(label) && isOptionalString(source_id);
    });

    if (!linksValid) {
      return false;
    }
  }

  if (highlights !== undefined) {
    if (!Array.isArray(highlights)) {
      return false;
    }

    const highlightsValid = highlights.every((highlight) => {
      if (!isRecord(highlight)) {
        return false;
      }

      const highlightRecord = highlight as Record<string, unknown>;
      const { id, severity, note, status, source_id } = highlightRecord;

      return (
        isOptionalString(id) &&
        isOptionalString(severity) &&
        isOptionalString(note) &&
        isOptionalString(status) &&
        isOptionalString(source_id)
      );
    });

    if (!highlightsValid) {
      return false;
    }
  }

  if (policy !== undefined) {
    if (!isRecord(policy)) {
      return false;
    }

    const policyRecord = policy as Record<string, unknown>;
    if (!isOptionalNumber(policyRecord.kev_mttr_days)) {
      return false;
    }
  }

  if (checks !== undefined) {
    if (!isRecord(checks)) {
      return false;
    }

    const checksRecord = checks as Record<string, unknown>;
    if (!isOptionalNumber(checksRecord.open_kev)) {
      return false;
    }
  }

  return true;
}

export function C1Component({ data, featuredType }: C1ComponentProps) {
  const { data: appSettings } = useAppSettings();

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
  
  // Parse demo_availability if it's a string
  let demoAvailability = data.demo_availability;
  if (typeof demoAvailability === 'string') {
    try {
      demoAvailability = JSON.parse(demoAvailability);
    } catch (e) {
      console.error('Failed to parse demo_availability:', e);
      demoAvailability = undefined;
    }
  }
  
  const advertisementsData = (data as any).advertisements;
  const advertisements = Array.isArray(advertisementsData) ? advertisementsData : [];
  const securitySummary = isRiskAndRemedySummary(data.risk_and_remedy) ? data.risk_and_remedy : undefined;

  const preparedPartners = preprocessPartners(partnerItems, data.metadata);

  return (
    <div className="space-y-6">
      {featuredType && (
        <Card className="border-primary bg-gradient-to-r from-primary/10 via-primary/5 to-background pdf-no-break">
          <CardContent className="flex items-center gap-4 py-4">
            {featuredType === 'analyst_pick' && (
              <div className="flex items-center gap-4">
                {appSettings?.heroImageUrl && (
                  <img 
                    src={appSettings.heroImageUrl} 
                    alt={appSettings.heroImageAlt || "Logo"} 
                    className="h-16 w-auto object-contain"
                  />
                )}
                <div className="flex items-center gap-3 bg-primary text-primary-foreground px-4 py-2 rounded-lg">
                  <Award className="h-6 w-6" />
                  <span className="text-lg font-bold">Analyst Pick</span>
                </div>
              </div>
            )}
            {featuredType === 'community_pick' && (
              <div className="flex items-center gap-3 bg-secondary text-secondary-foreground px-4 py-2 rounded-lg">
                <Users className="h-6 w-6" />
                <span className="text-lg font-bold">Community Pick</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <ReportSummaryCard title={data.title} summary={data.summary} sentimentScore={sentiment?.score} />

      <SecurityResponseCard risk={securitySummary} />

      <div className="grid gap-6 lg:grid-cols-2 pdf-no-break">
        <SentimentQuotesCard quotes={sentimentQuotes} />
        <SkillsRadarCard data={skillsRadar} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 pdf-no-break">
        <CostBreakdownCard items={costItems} total={data.costs?.total_cost} currency={data.costs?.currency} />
        <DemoAvailabilityCard data={demoAvailability} />
        <PartnersCard partners={preparedPartners} summary={data.partners?.summary} />
      </div>

      {advertisements.length > 0 && (
        <div className="mt-8 space-y-4">
          <h3 className="text-lg font-semibold text-muted-foreground">Sponsored Content</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advertisements.map((ad: any) => (
              <Card key={ad.id} className="border-primary/20 bg-gradient-to-br from-background to-primary/5 pdf-no-break">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="mb-2 inline-block rounded-full bg-secondary px-3 py-1 text-xs">
                        Sponsored
                      </div>
                      <CardTitle className="text-lg">{ad.title}</CardTitle>
                    </div>
                  </div>
                  {ad.description && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {ad.description}
                    </p>
                  )}
                </CardHeader>
                {ad.image_url && (
                  <CardContent>
                    <img 
                      src={ad.image_url} 
                      alt={ad.title}
                      className="w-full h-auto rounded-lg object-cover"
                    />
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export type { C1ReportData };

export default C1Component;
