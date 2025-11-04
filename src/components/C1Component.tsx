import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CostBreakdownCard } from "@/features/dashboards/c1/components/CostBreakdownCard";
import { PartnersCard } from "@/features/dashboards/c1/components/PartnersCard";
import { ReportSummaryCard } from "@/features/dashboards/c1/components/ReportSummaryCard";
import { SentimentQuotesCard } from "@/features/dashboards/c1/components/SentimentQuotesCard";
import { SkillsRadarCard } from "@/features/dashboards/c1/components/SkillsRadarCard";
import { preprocessPartners } from "@/features/dashboards/c1/partners";
import type { C1ReportData } from "@/features/dashboards/c1/types";

interface C1ComponentProps {
  data?: C1ReportData | null;
}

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
  const advertisementsData = (data as any).advertisements;
  const advertisements = Array.isArray(advertisementsData) ? advertisementsData : [];

  const preparedPartners = preprocessPartners(partnerItems, data.metadata);

  return (
    <div className="space-y-6">
      <ReportSummaryCard title={data.title} summary={data.summary} sentimentScore={sentiment?.score} />

      <div className="grid gap-6 lg:grid-cols-2">
        <SentimentQuotesCard quotes={sentimentQuotes} />
        <SkillsRadarCard data={skillsRadar} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <CostBreakdownCard items={costItems} total={data.costs?.total_cost} currency={data.costs?.currency} />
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
