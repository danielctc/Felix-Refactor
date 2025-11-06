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
  console.log('[InteractiveGanttChart] Component mounting with data:', {
    title,
    phasesCount: phases.length,
    sprintsCount: sprints.length,
    milestonesCount: milestones.length,
    startDate,
    endDate
  });

  const [zoomLevel, setZoomLevel] = useState(1);
  const [selectedElement, setSelectedElement] = useState<SelectedElement>(null);
  const [visibleElements, setVisibleElements] = useState({
    phases: true,
    sprints: true,
    milestones: true
  });
  const chartRef = useRef<HTMLDivElement>(null);

  // Determine project bounds
  const allDates = [
    ...phases.flatMap(p => [p.startDate, p.endDate]),
    ...sprints.flatMap(s => [s.startDate, s.endDate]),
    ...milestones.map(m => m.date),
  ].filter(Boolean);

  console.log('[InteractiveGanttChart] All dates:', allDates);

  if (allDates.length === 0 && !startDate && !endDate) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No timeline data available</p>
        </CardContent>
      </Card>
    );
  }

  const projectStart = startDate ? parseDate(startDate) : parseDate(allDates[0]);
  const projectEnd = endDate ? parseDate(endDate) : parseDate(allDates[allDates.length - 1]);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev * 1.5, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev / 1.5, 0.5));
  const handleResetView = () => {
    setZoomLevel(1);
    setSelectedElement(null);
  };

  const handleExport = () => {
    if (!chartRef.current) return;
    // Simple export notification - in production, use html2canvas or similar
    alert("Export functionality would render this chart as PNG. Integrate html2canvas for production use.");
  };

  const toggleVisibility = (element: 'phases' | 'sprints' | 'milestones') => {
    setVisibleElements(prev => ({ ...prev, [element]: !prev[element] }));
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
          
          {/* Control Panel */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t">
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant={visibleElements.phases ? "default" : "outline"}
                onClick={() => toggleVisibility('phases')}
              >
                {visibleElements.phases ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
                Phases
              </Button>
              <Button 
                size="sm" 
                variant={visibleElements.sprints ? "default" : "outline"}
                onClick={() => toggleVisibility('sprints')}
              >
                {visibleElements.sprints ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
                Sprints
              </Button>
              <Button 
                size="sm" 
                variant={visibleElements.milestones ? "default" : "outline"}
                onClick={() => toggleVisibility('milestones')}
              >
                {visibleElements.milestones ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
                Milestones
              </Button>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleResetView}>
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div ref={chartRef} className="space-y-6" style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left', transition: 'transform 0.3s ease' }}>
            {/* Project Duration */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">
                  {format(projectStart, "dd MMM yyyy")} → {format(projectEnd, "dd MMM yyyy")}
                </span>
              </div>
              <span className="text-muted-foreground">
                {differenceInDays(projectEnd, projectStart)} days
              </span>
            </div>

            {/* Timeline */}
            <div className="relative min-h-[300px] border rounded-lg bg-muted/20 p-4">
              {/* Phases */}
              {visibleElements.phases && phases.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-sm font-semibold mb-3">Phases</h3>
                  <div className="space-y-2">
                    {phases.map((phase, idx) => {
                      const left = calculatePosition(phase.startDate, projectStart, projectEnd);
                      const width = calculateWidth(phase.startDate, phase.endDate, projectStart, projectEnd);
                      const color = getPhaseColor(phase.name, phase.color);

                      return (
                        <div 
                          key={idx} 
                          className="relative h-10 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedElement({ type: 'phase', data: phase })}
                        >
                          <div
                            className="absolute h-full rounded flex items-center px-2 text-white text-xs font-medium shadow-sm"
                            style={{
                              left: `${left}%`,
                              width: `${width}%`,
                              backgroundColor: color,
                            }}
                          >
                            {phase.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sprints */}
              {visibleElements.sprints && sprints.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-sm font-semibold mb-3">Sprints</h3>
                  <div className="space-y-1">
                    {sprints.map((sprint, idx) => {
                      const left = calculatePosition(sprint.startDate, projectStart, projectEnd);
                      const width = calculateWidth(sprint.startDate, sprint.endDate, projectStart, projectEnd);

                      return (
                        <div 
                          key={idx} 
                          className="relative h-8 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedElement({ type: 'sprint', data: sprint })}
                        >
                          <div
                            className="absolute h-full rounded border-2 border-primary/40 bg-primary/10 flex items-center px-2 text-xs font-medium"
                            style={{
                              left: `${left}%`,
                              width: `${width}%`,
                            }}
                          >
                            Sprint {sprint.number}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Milestones */}
              {visibleElements.milestones && milestones.length > 0 && (
                <div className="relative h-20">
                  {milestones.map((milestone, idx) => {
                    const left = calculatePosition(milestone.date, projectStart, projectEnd);
                    const color = getMilestoneColor(milestone.type);

                    return (
                      <div
                        key={idx}
                        className="absolute cursor-pointer group"
                        style={{ left: `${left}%`, top: 0 }}
                        onClick={() => setSelectedElement({ type: 'milestone', data: milestone })}
                      >
                        <div className="flex flex-col items-center">
                          <Flag className="h-6 w-6 transition-transform group-hover:scale-110" style={{ color }} />
                          <span className="text-xs mt-1 whitespace-nowrap">{milestone.name}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: PHASE_COLORS.prepare }} />
                <span>Phase</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded border-2 border-primary/40 bg-primary/10" />
                <span>Sprint</span>
              </div>
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4" style={{ color: MILESTONE_COLORS.gate }} />
                <span>Milestone</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detail Panel */}
      {selectedElement && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>
                {'name' in selectedElement.data ? selectedElement.data.name : `Sprint ${(selectedElement.data as GanttSprint).number}`}
              </span>
              <Badge>{selectedElement.type}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedElement.type === 'phase' && (
              <div className="space-y-2">
                <p className="text-sm">{(selectedElement.data as GanttPhase).description}</p>
                {(selectedElement.data as GanttPhase).deliverables && (
                  <div>
                    <p className="text-sm font-semibold">Deliverables:</p>
                    <ul className="list-disc list-inside text-sm text-muted-foreground">
                      {(selectedElement.data as GanttPhase).deliverables?.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {selectedElement.type === 'sprint' && (
              <p className="text-sm">{(selectedElement.data as GanttSprint).goal}</p>
            )}
            {selectedElement.type === 'milestone' && (
              <p className="text-sm">{(selectedElement.data as GanttMilestone).description}</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
