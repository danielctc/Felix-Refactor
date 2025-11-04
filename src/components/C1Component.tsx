import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, Users } from "lucide-react";
import { CostBreakdownCard } from "@/features/dashboards/c1/components/CostBreakdownCard";
import { DemoAvailabilityCard } from "@/features/dashboards/c1/components/DemoAvailabilityCard";
import { PartnersCard } from "@/features/dashboards/c1/components/PartnersCard";
import { ReportSummaryCard } from "@/features/dashboards/c1/components/ReportSummaryCard";
import { SentimentQuotesCard } from "@/features/dashboards/c1/components/SentimentQuotesCard";
import { SkillsRadarCard } from "@/features/dashboards/c1/components/SkillsRadarCard";
import { SecurityResponseCard, type RiskAndRemedySummary } from "@/features/dashboards/c1/components/SecurityResponseCard";
import { preprocessPartners } from "@/features/dashboards/c1/partners";
import type { C1ReportData } from "@/features/dashboards/c1/types";
import { useAppSettings } from "@/components/useAppSettings";

interface C1ComponentProps {
  data?: C1ReportData | null;
  featuredType?: string | null;
}

function isRiskAndRemedySummary(value: unknown): value is RiskAndRemedySummary {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;

  const isOptionalPlainObject = (entry: unknown) =>
    entry === undefined || (entry !== null && typeof entry === "object" && !Array.isArray(entry));

  const isOptionalArray = (entry: unknown) => entry === undefined || Array.isArray(entry);

  return (
    isOptionalPlainObject(record.kev_cve) &&
    isOptionalPlainObject(record.response_metrics) &&
    isOptionalArray(record.owned_links) &&
    isOptionalArray(record.highlights) &&
    isOptionalPlainObject(record.policy) &&
    isOptionalPlainObject(record.checks)
  );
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
  const demoAvailability = data.demo_availability;
  const advertisementsData = (data as any).advertisements;
  const advertisements = Array.isArray(advertisementsData) ? advertisementsData : [];
  const securitySummary = isRiskAndRemedySummary(data.risk_and_remedy) ? data.risk_and_remedy : undefined;

  const preparedPartners = preprocessPartners(partnerItems, data.metadata);

  return (
    <div className="space-y-6">
      {featuredType && (
        <Card className="border-primary bg-gradient-to-r from-primary/10 via-primary/5 to-background">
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

      <div className="grid gap-6 lg:grid-cols-2">
        <SentimentQuotesCard quotes={sentimentQuotes} />
        <SkillsRadarCard data={skillsRadar} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <CostBreakdownCard items={costItems} total={data.costs?.total_cost} currency={data.costs?.currency} />
        <DemoAvailabilityCard data={demoAvailability} />
        <PartnersCard partners={preparedPartners} summary={data.partners?.summary} />
      </div>

      {advertisements.length > 0 && (
        <div className="mt-8 space-y-4">
          <h3 className="text-lg font-semibold text-muted-foreground">Sponsored Content</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advertisements.map((ad: any) => (
              <Card key={ad.id} className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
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
