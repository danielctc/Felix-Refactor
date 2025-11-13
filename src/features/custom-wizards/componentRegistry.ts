import { GanttChart } from "@/components/report-studio/GanttChart";
import { CostBreakdownCard } from "@/components/report-studio/CostBreakdownCard";
import { SkillsRadarCard } from "@/components/report-studio/SkillsRadarCard";
import { ReportSummaryCard } from "@/components/report-studio/ReportSummaryCard";
import { SupportingEvidenceCard } from "@/components/report-studio/SupportingEvidenceCard";
import { AnalyticsSnapshot } from "@/components/report-studio/AnalyticsSnapshot";
import { AdoptionCurves } from "@/components/report-studio/AdoptionCurves";
import { TechFitMap } from "@/components/report-studio/TechFitMap";
import { SignalCurve } from "@/components/report-studio/SignalCurve";
import { CapabilityLadder } from "@/components/report-studio/CapabilityLadder";
import { ValueMap } from "@/components/report-studio/ValueMap";
import { FeaturePriorityGrid } from "@/components/report-studio/FeaturePriorityGrid";
import { SignalHorizon } from "@/components/report-studio/SignalHorizon";

export const COMPONENT_REGISTRY = {
  'gantt-chart': GanttChart,
  'cost-breakdown-card': CostBreakdownCard,
  'skills-radar-card': SkillsRadarCard,
  'report-summary-card': ReportSummaryCard,
  'supporting-evidence-card': SupportingEvidenceCard,
  'analytics-snapshot': AnalyticsSnapshot,
  'adoption-curves': AdoptionCurves,
  'tech-fit-map': TechFitMap,
  'signal-curve': SignalCurve,
  'capability-ladder': CapabilityLadder,
  'value-map': ValueMap,
  'feature-priority-grid': FeaturePriorityGrid,
  'signal-horizon': SignalHorizon,
};

export type ComponentId = keyof typeof COMPONENT_REGISTRY;
