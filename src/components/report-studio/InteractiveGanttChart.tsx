/**
 * INTERACTIVE GANTT CHART COMPONENT
 * 
 * Enhanced version with zoom, pan, filtering, click interactions, and export
 * RESTRICTED: Only used for practice assessment reports
 */

import { useState, useRef, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Flag, Target, ZoomIn, ZoomOut, RotateCcw, Download, Eye, EyeOff, Info } from "lucide-react";
import { format, parseISO, differenceInDays, isValid, addDays } from "date-fns";
import { GanttPhase, GanttMilestone, GanttSprint, GanttChartProps } from "./GanttChart";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

const parseDate = (dateStr: string | undefined | null): Date | null => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  let date = parseISO(dateStr);
  if (isValid(date)) return date;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValid(date)) return date;
  }
  return null;
};

const parseDateSafe = (dateStr: string | undefined | null): Date => {
  const parsed = parseDate(dateStr);
  return parsed || new Date();
};

const calculatePosition = (date: string, projectStart: Date, projectEnd: Date, zoomLevel: number, panOffset: number): number => {
  const targetDate = parseDateSafe(date);
  const totalDays = differenceInDays(projectEnd, projectStart);
  const daysFromStart = differenceInDays(targetDate, projectStart);
  const basePosition = (daysFromStart / totalDays) * 100;
  return Math.max(0, Math.min(100, (basePosition * zoomLevel) + panOffset));
};

const calculateWidth = (start: string, end: string, projectStart: Date, projectEnd: Date, zoomLevel: number): number => {
  const startDate = parseDateSafe(start);
  const endDate = parseDateSafe(end);
  const totalDays = differenceInDays(projectEnd, projectStart);
  const duration = differenceInDays(endDate, startDate);
  return Math.max(2, (duration / totalDays) * 100 * zoomLevel);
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

type VisibilityFilters = {
  phases: boolean;
  sprints: boolean;
  milestones: boolean;
};

export function InteractiveGanttChart({
  title = "Project Timeline",
  description,
  phases = [],
  milestones = [],
  sprints = [],
  startDate,
  endDate,
}: GanttChartProps) {
  // State for interactivity
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState(0);
  const [selectedElement, setSelectedElement] = useState<SelectedElement>(null);
  const [visibility, setVisibility] = useState<VisibilityFilters>({
    phases: true,
    sprints: true,
    milestones: true,
  });
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter valid items
  const validPhases = useMemo(() => 
    phases.filter(p => p.startDate && p.endDate && parseDate(p.startDate) && parseDate(p.endDate)),
    [phases]
  );
  const validSprints = useMemo(() => 
    sprints.filter(s => s.startDate && s.endDate && parseDate(s.startDate) && parseDate(s.endDate)),
    [sprints]
  );
  const validMilestones = useMemo(() => 
    milestones.filter(m => m.date && parseDate(m.date)),
    [milestones]
  );

  // Calculate project bounds
  const allDates = useMemo(() => [
    ...validPhases.flatMap(p => [p.startDate, p.endDate]),
    ...validSprints.flatMap(s => [s.startDate, s.endDate]),
    ...validMilestones.map(m => m.date),
  ].filter(d => d && parseDate(d)), [validPhases, validSprints, validMilestones]);

  if (allDates.length === 0 && !startDate && !endDate) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {title}
          </CardTitle>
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
  const totalDays = differenceInDays(projectEnd, projectStart);

  // Generate month markers
  const monthMarkers: Array<{ label: string; position: number }> = [];
  let currentDate = new Date(projectStart);
  while (currentDate <= projectEnd) {
    const position = calculatePosition(currentDate.toISOString(), projectStart, projectEnd, zoomLevel, panOffset);
    if (position >= 0 && position <= 100) {
      monthMarkers.push({
        label: format(currentDate, 'MMM yyyy'),
        position
      });
    }
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  // Zoom controls
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev * 1.5, 4));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev / 1.5, 0.5));
  const handleReset = () => {
    setZoomLevel(1);
    setPanOffset(0);
    setSelectedElement(null);
  };

  // Toggle visibility
  const toggleVisibility = (key: keyof VisibilityFilters) => {
    setVisibility(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Export to PNG (simplified - just shows alert for now)
  const handleExport = () => {
    alert('Export functionality: In production, this would export the timeline as PNG/PDF');
  };

  return (
    <TooltipProvider>
      <Card data-pdf-chart="interactive-gantt-chart">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {title}
              </CardTitle>
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            
            {/* Control buttons */}
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleZoomIn}>
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleZoomOut}>
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset View</TooltipContent>
              </Tooltip>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleExport}>
                    <Download className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export Timeline</TooltipContent>
              </Tooltip>
            </div>
          </div>
          
          {/* Project info */}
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
            <span className="text-primary">
              Zoom: {Math.round(zoomLevel * 100)}%
            </span>
          </div>
          
          {/* Visibility toggles */}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-muted-foreground">Show:</span>
            {validPhases.length > 0 && (
              <Button
                variant={visibility.phases ? "default" : "outline"}
                size="sm"
                className="h-6 text-xs"
                onClick={() => toggleVisibility('phases')}
              >
                {visibility.phases ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                Phases ({validPhases.length})
              </Button>
            )}
            {validSprints.length > 0 && (
              <Button
                variant={visibility.sprints ? "default" : "outline"}
                size="sm"
                className="h-6 text-xs"
                onClick={() => toggleVisibility('sprints')}
              >
                {visibility.sprints ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                Sprints ({validSprints.length})
              </Button>
            )}
            {validMilestones.length > 0 && (
              <Button
                variant={visibility.milestones ? "default" : "outline"}
                size="sm"
                className="h-6 text-xs"
                onClick={() => toggleVisibility('milestones')}
              >
                {visibility.milestones ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                Milestones ({validMilestones.length})
              </Button>
            )}
          </div>
        </CardHeader>
        
        <CardContent>
          <div ref={containerRef} className="space-y-6 overflow-hidden">
            {/* Month timeline header */}
            <div className="relative h-8 border-b border-border overflow-hidden">
              {monthMarkers.map((marker, idx) => (
                <div
                  key={idx}
                  className="absolute top-0 text-xs text-muted-foreground transition-all duration-200"
                  style={{ left: `${marker.position}%` }}
                >
                  <div className="flex flex-col items-start">
                    <span className="font-medium whitespace-nowrap">{marker.label}</span>
                    <div className="w-px h-4 bg-border" />
                  </div>
                </div>
              ))}
            </div>

            {/* Phases */}
            {visibility.phases && validPhases.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold">Rollout Phases</h4>
                {validPhases.map((phase, idx) => {
                  const startPos = calculatePosition(phase.startDate, projectStart, projectEnd, zoomLevel, panOffset);
                  const width = calculateWidth(phase.startDate, phase.endDate, projectStart, projectEnd, zoomLevel);
                  const color = getPhaseColor(phase.name, phase.color);
                  const isSelected = selectedElement?.type === 'phase' && selectedElement.data === phase;

                  return (
                    <div key={idx} className="relative h-12">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className={`absolute h-full rounded flex items-center px-3 text-white text-xs font-medium shadow-sm cursor-pointer transition-all duration-200 ${
                              isSelected ? 'ring-2 ring-primary ring-offset-2 shadow-lg scale-105' : 'hover:shadow-md hover:scale-[1.02]'
                            }`}
                            style={{
                              left: `${startPos}%`,
                              width: `${width}%`,
                              backgroundColor: color,
                            }}
                            onClick={() => setSelectedElement(isSelected ? null : { type: 'phase', data: phase })}
                          >
                            <span className="truncate">{phase.name}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <div className="space-y-1">
                            <div className="font-semibold">{phase.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {format(parseDateSafe(phase.startDate), 'dd/MM/yyyy')} - {format(parseDateSafe(phase.endDate), 'dd/MM/yyyy')}
                            </div>
                            {phase.description && <div className="text-xs">{phase.description}</div>}
                            {phase.deliverables && phase.deliverables.length > 0 && (
                              <div className="text-xs">
                                <strong>Deliverables:</strong> {phase.deliverables.join(', ')}
                              </div>
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sprints */}
            {visibility.sprints && validSprints.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Sprint Schedule</h4>
                <div className="relative h-8">
                  {validSprints.map((sprint, idx) => {
                    const startPos = calculatePosition(sprint.startDate, projectStart, projectEnd, zoomLevel, panOffset);
                    const width = calculateWidth(sprint.startDate, sprint.endDate, projectStart, projectEnd, zoomLevel);
                    const isSelected = selectedElement?.type === 'sprint' && selectedElement.data === sprint;

                    return (
                      <Tooltip key={idx}>
                        <TooltipTrigger asChild>
                          <div
                            className={`absolute h-full border border-primary/30 bg-primary/10 rounded flex items-center justify-center cursor-pointer transition-all duration-200 ${
                              isSelected ? 'ring-2 ring-primary bg-primary/20' : 'hover:bg-primary/20'
                            }`}
                            style={{
                              left: `${startPos}%`,
                              width: `${width}%`,
                            }}
                            onClick={() => setSelectedElement(isSelected ? null : { type: 'sprint', data: sprint })}
                          >
                            <span className="text-xs font-medium text-primary">S{sprint.number}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                          <div className="space-y-1">
                            <div className="font-semibold">Sprint {sprint.number}</div>
                            <div className="text-xs text-muted-foreground">
                              {format(parseDateSafe(sprint.startDate), 'dd/MM/yyyy')} - {format(parseDateSafe(sprint.endDate), 'dd/MM/yyyy')}
                            </div>
                            {sprint.goal && <div className="text-xs">{sprint.goal}</div>}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Milestones */}
            {visibility.milestones && validMilestones.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Key Milestones</h4>
                <div className="relative h-20">
                  {validMilestones.map((milestone, idx) => {
                    const position = calculatePosition(milestone.date, projectStart, projectEnd, zoomLevel, panOffset);
                    const color = getMilestoneColor(milestone.type);
                    const isSelected = selectedElement?.type === 'milestone' && selectedElement.data === milestone;

                    return (
                      <Tooltip key={idx}>
                        <TooltipTrigger asChild>
                          <div
                            className={`absolute top-0 cursor-pointer transition-all duration-200 ${
                              isSelected ? 'scale-125' : 'hover:scale-110'
                            }`}
                            style={{ left: `${position}%` }}
                            onClick={() => setSelectedElement(isSelected ? null : { type: 'milestone', data: milestone })}
                          >
                            <div className="flex flex-col items-center -translate-x-1/2">
                              <div
                                className={`w-3 h-3 rotate-45 border-2 shadow-sm ${isSelected ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                                style={{
                                  backgroundColor: color,
                                  borderColor: color,
                                }}
                              />
                              <div className="w-px h-10 bg-border" />
                            </div>
                            <div className="absolute top-12 left-0 -translate-x-1/2">
                              <Badge variant={isSelected ? "default" : "outline"} className="text-xs whitespace-nowrap">
                                {milestone.name}
                              </Badge>
                            </div>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                          <div className="space-y-1">
                            <div className="font-semibold">{milestone.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {format(parseDateSafe(milestone.date), 'dd/MM/yyyy')}
                            </div>
                            {milestone.type && <Badge variant="secondary" className="text-xs">{milestone.type}</Badge>}
                            {milestone.description && <div className="text-xs">{milestone.description}</div>}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected element details */}
            {selectedElement && (
              <div className="p-4 bg-muted/50 rounded-lg border">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4 text-primary" />
                      <span className="font-semibold">
                        {selectedElement.type === 'phase' && (selectedElement.data as GanttPhase).name}
                        {selectedElement.type === 'sprint' && `Sprint ${(selectedElement.data as GanttSprint).number}`}
                        {selectedElement.type === 'milestone' && (selectedElement.data as GanttMilestone).name}
                      </span>
                      <Badge variant="secondary" className="text-xs">{selectedElement.type}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {selectedElement.type === 'phase' && (
                        <>
                          {format(parseDateSafe((selectedElement.data as GanttPhase).startDate), 'dd MMM yyyy')} - 
                          {format(parseDateSafe((selectedElement.data as GanttPhase).endDate), 'dd MMM yyyy')}
                        </>
                      )}
                      {selectedElement.type === 'sprint' && (
                        <>
                          {format(parseDateSafe((selectedElement.data as GanttSprint).startDate), 'dd MMM yyyy')} - 
                          {format(parseDateSafe((selectedElement.data as GanttSprint).endDate), 'dd MMM yyyy')}
                        </>
                      )}
                      {selectedElement.type === 'milestone' && (
                        format(parseDateSafe((selectedElement.data as GanttMilestone).date), 'dd MMM yyyy')
                      )}
                    </div>
                    {selectedElement.type === 'phase' && (selectedElement.data as GanttPhase).description && (
                      <p className="text-sm mt-2">{(selectedElement.data as GanttPhase).description}</p>
                    )}
                    {selectedElement.type === 'sprint' && (selectedElement.data as GanttSprint).goal && (
                      <p className="text-sm mt-2"><strong>Goal:</strong> {(selectedElement.data as GanttSprint).goal}</p>
                    )}
                    {selectedElement.type === 'milestone' && (selectedElement.data as GanttMilestone).description && (
                      <p className="text-sm mt-2">{(selectedElement.data as GanttMilestone).description}</p>
                    )}
                    {selectedElement.type === 'phase' && (selectedElement.data as GanttPhase).deliverables && (
                      <div className="mt-2">
                        <strong className="text-sm">Deliverables:</strong>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-1">
                          {(selectedElement.data as GanttPhase).deliverables?.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedElement(null)}>
                    Close
                  </Button>
                </div>
              </div>
            )}

            {/* Legend */}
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
    </TooltipProvider>
  );
}
