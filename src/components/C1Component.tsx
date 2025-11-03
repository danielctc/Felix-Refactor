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
    </div>
  );
}

export type { C1ReportData };

export default C1Component;
