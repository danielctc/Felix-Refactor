/**
 * GANTT CHART COMPONENT
 * 
 * Visualizes project timelines with phases, sprints, and milestones.
 * Easy to modify: adjust colors, spacing, date formatting below.
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Flag, Target } from "lucide-react";
import { format, parseISO, differenceInDays, isValid } from "date-fns";

// === GANTT CHART TYPES ===
export interface GanttPhase {
  name: string;
  startDate: string; // ISO date or DD/MM/YYYY
  endDate: string;
  color?: string;
  description?: string;
  deliverables?: string[];
}

export interface GanttMilestone {
  name: string;
  date: string;
  type?: 'gate' | 'release' | 'review' | 'decision';
  description?: string;
}

export interface GanttSprint {
  number: number;
  startDate: string;
  endDate: string;
  goal?: string;
}

export interface GanttChartProps {
  title?: string;
  description?: string;
  phases?: GanttPhase[];
  milestones?: GanttMilestone[];
  sprints?: GanttSprint[];
  startDate?: string;
  endDate?: string;
}

// === COLOR PALETTE ===
// Modify these to change the visual theme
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

/**
 * DATE PARSING HELPER
 * Handles both ISO (YYYY-MM-DD) and UK (DD/MM/YYYY) formats
 * Returns null for invalid/missing dates
 */
const parseDate = (dateStr: string | undefined | null): Date | null => {
  // Return null if no date string provided
  if (!dateStr || typeof dateStr !== 'string') return null;
  
  // Try ISO format first
  let date = parseISO(dateStr);
  if (isValid(date)) return date;
  
  // Try DD/MM/YYYY format
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValid(date)) return date;
  }
  
  // Return null for unparseable dates
  return null;
};

/**
 * Safe date parser that returns current date as fallback
 */
const parseDateSafe = (dateStr: string | undefined | null): Date => {
  const parsed = parseDate(dateStr);
  return parsed || new Date();
};

/**
 * CALCULATE POSITION
 * Converts dates to percentage positions on the timeline
 */
const calculatePosition = (date: string, projectStart: Date, projectEnd: Date): number => {
  const targetDate = parseDateSafe(date);
  const totalDays = differenceInDays(projectEnd, projectStart);
  const daysFromStart = differenceInDays(targetDate, projectStart);
  return Math.max(0, Math.min(100, (daysFromStart / totalDays) * 100));
};

/**
 * CALCULATE WIDTH
 * Calculates the width percentage for a phase/sprint bar
 */
const calculateWidth = (start: string, end: string, projectStart: Date, projectEnd: Date): number => {
  const startPos = calculatePosition(start, projectStart, projectEnd);
  const endPos = calculatePosition(end, projectStart, projectEnd);
  return Math.max(2, endPos - startPos); // Minimum 2% width for visibility
};

/**
 * GET PHASE COLOR
 * Maps phase names to colors
 */
const getPhaseColor = (phaseName: string, customColor?: string): string => {
  if (customColor) return customColor;
  const normalizedName = phaseName.toLowerCase();
  if (normalizedName.includes('prepare')) return PHASE_COLORS.prepare;
  if (normalizedName.includes('pilot')) return PHASE_COLORS.pilot;
  if (normalizedName.includes('scale')) return PHASE_COLORS.scale;
  if (normalizedName.includes('stabilize') || normalizedName.includes('stable')) return PHASE_COLORS.stabilize;
  return PHASE_COLORS.default;
};

/**
 * GET MILESTONE COLOR
 * Maps milestone types to colors
 */
const getMilestoneColor = (type?: string): string => {
  if (!type) return MILESTONE_COLORS.default;
  return MILESTONE_COLORS[type as keyof typeof MILESTONE_COLORS] || MILESTONE_COLORS.default;
};

/**
 * GANTT CHART COMPONENT
 */
export function GanttChart({
  title = "Project Timeline",
  description,
  phases = [],
  milestones = [],
  sprints = [],
  startDate,
  endDate,
}: GanttChartProps) {
  // Filter out items with invalid dates
  const validPhases = phases.filter(p => p.startDate && p.endDate && parseDate(p.startDate) && parseDate(p.endDate));
  const validSprints = sprints.filter(s => s.startDate && s.endDate && parseDate(s.startDate) && parseDate(s.endDate));
  const validMilestones = milestones.filter(m => m.date && parseDate(m.date));

  // Determine project bounds from valid items only
  const allDates = [
    ...validPhases.flatMap(p => [p.startDate, p.endDate]),
    ...validSprints.flatMap(s => [s.startDate, s.endDate]),
    ...validMilestones.map(m => m.date),
  ].filter(d => d && parseDate(d));

  if (allDates.length === 0 && !startDate && !endDate) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">No timeline data available</p>
        </CardContent>
      </Card>
    );
  }

  const projectStart = parseDateSafe(startDate || allDates[0]);
  const projectEnd = parseDateSafe(endDate || allDates[allDates.length - 1]);

  // Generate month markers
  const totalDays = differenceInDays(projectEnd, projectStart);
  const monthMarkers: Array<{ label: string; position: number }> = [];
  
  let currentDate = new Date(projectStart);
  while (currentDate <= projectEnd) {
    const position = calculatePosition(currentDate.toISOString(), projectStart, projectEnd);
    monthMarkers.push({
      label: format(currentDate, 'MMM yyyy'),
      position
    });
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  return (
    <Card data-pdf-chart="gantt-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Start: {format(projectStart, 'dd/MM/yyyy')}
          </span>
          <span className="flex items-center gap-1">
            <Flag className="h-3 w-3" />
            End: {format(projectEnd, 'dd/MM/yyyy')}
          </span>
          <span className="flex items-center gap-1">
            <Target className="h-3 w-3" />
            Duration: {totalDays} days
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* === MONTH TIMELINE HEADER === */}
          <div className="relative h-8 border-b border-border">
            {monthMarkers.map((marker, idx) => (
              <div
                key={idx}
                className="absolute top-0 text-xs text-muted-foreground"
                style={{ left: `${marker.position}%` }}
              >
                <div className="flex flex-col items-start">
                  <span className="font-medium">{marker.label}</span>
                  <div className="w-px h-4 bg-border" />
                </div>
              </div>
            ))}
          </div>

          {/* === PHASES === */}
          {validPhases.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Rollout Phases</h4>
              {validPhases.map((phase, idx) => {
                const startPos = calculatePosition(phase.startDate, projectStart, projectEnd);
                const width = calculateWidth(phase.startDate, phase.endDate, projectStart, projectEnd);
                const color = getPhaseColor(phase.name, phase.color);

                return (
                  <div key={idx} className="relative h-12">
                    <div
                      className="absolute h-full rounded flex items-center px-3 text-white text-xs font-medium shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
                      style={{
                        left: `${startPos}%`,
                        width: `${width}%`,
                        backgroundColor: color,
                      }}
                    >
                      <span className="truncate">{phase.name}</span>
                      
                      {/* Tooltip on hover */}
                      <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                        <div className="bg-popover text-popover-foreground p-3 rounded-md shadow-lg border text-xs min-w-[200px]">
                          <div className="font-semibold mb-1">{phase.name}</div>
                          <div className="text-muted-foreground">
                            {format(parseDateSafe(phase.startDate), 'dd/MM/yyyy')} - {format(parseDateSafe(phase.endDate), 'dd/MM/yyyy')}
                          </div>
                          {phase.description && (
                            <div className="mt-2 text-muted-foreground">{phase.description}</div>
                          )}
                          {phase.deliverables && phase.deliverables.length > 0 && (
                            <div className="mt-2">
                              <div className="font-medium mb-1">Deliverables:</div>
                              <ul className="list-disc list-inside text-muted-foreground">
                                {phase.deliverables.map((d, i) => (
                                  <li key={i}>{d}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* === SPRINTS === */}
          {validSprints.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Sprint Schedule</h4>
              <div className="relative h-8">
                {validSprints.map((sprint, idx) => {
                  const startPos = calculatePosition(sprint.startDate, projectStart, projectEnd);
                  const width = calculateWidth(sprint.startDate, sprint.endDate, projectStart, projectEnd);

                  return (
                    <div
                      key={idx}
                      className="absolute h-full border border-primary/30 bg-primary/10 rounded flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer group"
                      style={{
                        left: `${startPos}%`,
                        width: `${width}%`,
                      }}
                    >
                      <span className="text-xs font-medium text-primary">S{sprint.number}</span>
                      
                      {/* Tooltip */}
                      {sprint.goal && (
                        <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                          <div className="bg-popover text-popover-foreground p-2 rounded-md shadow-lg border text-xs min-w-[150px]">
                            <div className="font-semibold mb-1">Sprint {sprint.number}</div>
                            <div className="text-muted-foreground text-xs">
                              {format(parseDateSafe(sprint.startDate), 'dd/MM/yyyy')} - {format(parseDateSafe(sprint.endDate), 'dd/MM/yyyy')}
                            </div>
                            <div className="mt-1 text-muted-foreground">{sprint.goal}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* === MILESTONES === */}
          {validMilestones.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Key Milestones</h4>
              <div className="relative h-16">
                {validMilestones.map((milestone, idx) => {
                  const position = calculatePosition(milestone.date, projectStart, projectEnd);
                  const color = getMilestoneColor(milestone.type);

                  return (
                    <div
                      key={idx}
                      className="absolute top-0 cursor-pointer group"
                      style={{ left: `${position}%` }}
                    >
                      {/* Milestone marker */}
                      <div className="flex flex-col items-center -translate-x-1/2">
                        <div
                          className="w-3 h-3 rotate-45 border-2 shadow-sm"
                          style={{
                            backgroundColor: color,
                            borderColor: color,
                          }}
                        />
                        <div className="w-px h-12 bg-border" />
                      </div>

                      {/* Milestone label */}
                      <div className="absolute top-14 left-0 -translate-x-1/2">
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {milestone.name}
                        </Badge>
                      </div>

                      {/* Tooltip */}
                      <div className="absolute top-full left-0 mt-8 -translate-x-1/2 hidden group-hover:block z-10">
                        <div className="bg-popover text-popover-foreground p-2 rounded-md shadow-lg border text-xs min-w-[150px]">
                          <div className="font-semibold mb-1">{milestone.name}</div>
                          <div className="text-muted-foreground">
                            {format(parseDateSafe(milestone.date), 'dd/MM/yyyy')}
                          </div>
                          {milestone.type && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {milestone.type}
                            </Badge>
                          )}
                          {milestone.description && (
                            <div className="mt-2 text-muted-foreground">{milestone.description}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* === LEGEND === */}
          <div className="flex flex-wrap gap-4 pt-4 border-t text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: PHASE_COLORS.prepare }} />
              <span className="text-muted-foreground">Phase</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border border-primary/30 bg-primary/10 rounded" />
              <span className="text-muted-foreground">Sprint</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rotate-45" style={{ backgroundColor: MILESTONE_COLORS.gate }} />
              <span className="text-muted-foreground">Milestone</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
