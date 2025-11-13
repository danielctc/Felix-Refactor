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
import { TechFitMapWithExplanation } from "@/components/report-studio/TechFitMapWithExplanation";
import { SignalCurveWithExplanation } from "@/components/report-studio/SignalCurveWithExplanation";
import { ValueMapWithExplanation } from "@/components/report-studio/ValueMapWithExplanation";
import { CapabilityLadderWithExplanation } from "@/components/report-studio/CapabilityLadderWithExplanation";
import { FeaturePriorityGridWithExplanation } from "@/components/report-studio/FeaturePriorityGridWithExplanation";
import { SignalHorizonWithExplanation } from "@/components/report-studio/SignalHorizonWithExplanation";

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
  'tech-fit-map-explained': TechFitMapWithExplanation,
  'signal-curve-explained': SignalCurveWithExplanation,
  'value-map-explained': ValueMapWithExplanation,
  'capability-ladder-explained': CapabilityLadderWithExplanation,
  'feature-priority-grid-explained': FeaturePriorityGridWithExplanation,
  'signal-horizon-explained': SignalHorizonWithExplanation,
};

export type ComponentId = keyof typeof COMPONENT_REGISTRY;
