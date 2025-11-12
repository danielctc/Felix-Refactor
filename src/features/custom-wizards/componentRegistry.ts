import { GanttChart } from "@/components/report-studio/GanttChart";
import { CostBreakdownCard } from "@/components/report-studio/CostBreakdownCard";
import { SkillsRadarCard } from "@/components/report-studio/SkillsRadarCard";
import { ReportSummaryCard } from "@/components/report-studio/ReportSummaryCard";
import { SupportingEvidenceCard } from "@/components/report-studio/SupportingEvidenceCard";
import { AnalyticsSnapshot } from "@/components/report-studio/AnalyticsSnapshot";
import { AdoptionCurves } from "@/components/report-studio/AdoptionCurves";

export const COMPONENT_REGISTRY = {
  'gantt-chart': GanttChart,
  'cost-breakdown-card': CostBreakdownCard,
  'skills-radar-card': SkillsRadarCard,
  'report-summary-card': ReportSummaryCard,
  'supporting-evidence-card': SupportingEvidenceCard,
  'analytics-snapshot': AnalyticsSnapshot,
  'adoption-curves': AdoptionCurves,
};

export type ComponentId = keyof typeof COMPONENT_REGISTRY;
