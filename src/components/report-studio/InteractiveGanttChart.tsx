/**
 * INTERACTIVE GANTT CHART COMPONENT
 * 
 * Enhanced version with zoom, pan, filtering, click interactions, and export
 */

import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Flag, Target, ZoomIn, ZoomOut, RotateCcw, Download, Eye, EyeOff } from "lucide-react";
import { format, parseISO, differenceInDays, isValid } from "date-fns";
import { GanttPhase, GanttMilestone, GanttSprint, GanttChartProps } from "./GanttChart";

// Color palettes
const PHASE_COLORS = {
  prepare: "hsl(221, 83%, 53%)",
  pilot: "hsl(142, 76%, 36%)",
  scale: "hsl(24, 100%, 50%)",
  stabilize: "hsl(262, 83%, 58%)",
  default: "hsl(var(--primary))"
};

const MILESTONE_COLORS = {
  gate: "hsl(0, 84%, 60%)",
  release: "hsl(142, 76%, 36%)",
  review: "hsl(39, 100%, 50%)",
  decision: "hsl(262, 83%, 58%)",
  default: "hsl(var(--primary))"
};

const parseDate = (dateStr: string): Date => {
  let date = parseISO(dateStr);
  if (isValid(date)) return date;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValid(date)) return date;
  }
  return new Date();
};

const calculatePosition = (date: string, projectStart: Date, projectEnd: Date): number => {
  const targetDate = parseDate(date);
  const totalDays = differenceInDays(projectEnd, projectStart);
  const daysFromStart = differenceInDays(targetDate, projectStart);
  return Math.max(0, Math.min(100, (daysFromStart / totalDays) * 100));
};

const calculateWidth = (start: string, end: string, projectStart: Date, projectEnd: Date): number => {
  const startPos = calculatePosition(start, projectStart, projectEnd);
  const endPos = calculatePosition(end, projectStart, projectEnd);
  return Math.max(2, endPos - startPos);
};

const getPhaseColor = (phaseName: string, customColor?: string): string => {
  if (customColor) return customColor;
  const normalizedName = phaseName.toLowerCase();
  if (normalizedName.includes('prepare')) return PHASE_COLORS.prepare;
  if (normalizedName.includes('pilot')) return PHASE_COLORS.pilot;
  if (normalizedName.includes('scale')) return PHASE_COLORS.scale;
  if (normalizedName.includes('stabilize') || normalizedName.includes('stable')) return PHASE_COLORS.stabilize;
  return PHASE_COLORS.default;
};

const getMilestoneColor = (type?: string): string => {
  if (!type) return MILESTONE_COLORS.default;
  return MILESTONE_COLORS[type as keyof typeof MILESTONE_COLORS] || MILESTONE_COLORS.default;
};

type SelectedElement = {
  type: 'phase' | 'sprint' | 'milestone';
  data: GanttPhase | GanttSprint | GanttMilestone;
} | null;

export function InteractiveGanttChart({
  title = "Project Timeline",
  description,
  phases = [],
  milestones = [],
  sprints = [],
  startDate,
  endDate,
}: GanttChartProps) {
  console.log('[InteractiveGanttChart] Component STARTING to render');
  
  // Test render - just return simple component first
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title} - TEST</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p>Interactive Gantt Chart Test</p>
          <p>Phases: {phases?.length || 0}</p>
          <p>Sprints: {sprints?.length || 0}</p>
          <p>Milestones: {milestones?.length || 0}</p>
        </div>
      </CardContent>
    </Card>
  );
}
