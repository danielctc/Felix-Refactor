import { GanttChart } from "@/components/report-studio/GanttChart";
import { CostBreakdownCard } from "@/features/dashboards/c1/components/CostBreakdownCard";
import { SkillsRadarCard } from "@/features/dashboards/c1/components/SkillsRadarCard";
import { ReportSummaryCard } from "@/features/dashboards/c1/components/ReportSummaryCard";
import { SupportingEvidenceCard } from "@/components/report-studio/SupportingEvidenceCard";
import { AnalyticsSnapshot } from "@/components/report-studio/AnalyticsSnapshot";

export const COMPONENT_REGISTRY = {
  'gantt-chart': GanttChart,
  'cost-breakdown-card': CostBreakdownCard,
  'skills-radar-card': SkillsRadarCard,
  'report-summary-card': ReportSummaryCard,
  'supporting-evidence-card': SupportingEvidenceCard,
  'analytics-snapshot': AnalyticsSnapshot,
};

export type ComponentId = keyof typeof COMPONENT_REGISTRY;
