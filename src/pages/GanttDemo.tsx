/**
 * GANTT CHART DEMO PAGE
 * 
 * Test page demonstrating the GanttChart component with comprehensive
 * sample data for a 6-month agile project.
 */

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { InteractiveGanttChart } from "@/components/report-studio/InteractiveGanttChart";
import { GanttPhase, GanttMilestone, GanttSprint } from "@/components/report-studio/GanttChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Layers, Flag } from "lucide-react";

export default function GanttDemo() {
  console.log('[GanttDemo] Page component mounting');
  
  // 6-month project: 01/12/2025 - 31/05/2026
  const projectStart = "01/12/2025";
  const projectEnd = "31/05/2026";

  // === 4 PHASES ===
  const phases: GanttPhase[] = [
    {
      name: "Prepare & Plan",
      startDate: "01/12/2025",
      endDate: "31/12/2025",
      color: "hsl(221, 83%, 53%)", // Blue
      description: "Project setup, requirements gathering, and initial planning",
      deliverables: [
        "Project charter and governance",
        "Technical architecture design",
        "Team onboarding and training plan"
      ]
    },
    {
      name: "Pilot Implementation",
      startDate: "01/01/2026",
      endDate: "28/02/2026",
      color: "hsl(142, 76%, 36%)", // Green
      description: "Small-scale pilot with 2-3 teams to validate approach",
      deliverables: [
        "Pilot environment setup",
        "Initial feature implementation",
        "Pilot user feedback and metrics"
      ]
    },
    {
      name: "Scale & Rollout",
      startDate: "01/03/2026",
      endDate: "30/04/2026",
      color: "hsl(24, 100%, 50%)", // Orange
      description: "Full-scale deployment across all teams and departments",
      deliverables: [
        "Production environment deployment",
        "Organization-wide training",
        "Integration with existing systems"
      ]
    },
    {
      name: "Stabilize & Optimize",
      startDate: "01/05/2026",
      endDate: "31/05/2026",
      color: "hsl(262, 83%, 58%)", // Purple
      description: "Performance tuning, bug fixes, and continuous improvement",
      deliverables: [
        "Performance optimization",
        "Documentation and knowledge base",
        "Support handover to operations team"
      ]
    }
  ];

  // === 12 SPRINTS (2-week sprints) ===
  const sprints: GanttSprint[] = [
    { number: 1, startDate: "01/12/2025", endDate: "14/12/2025", goal: "Setup development environment and tools" },
    { number: 2, startDate: "15/12/2025", endDate: "31/12/2025", goal: "Complete requirements and architecture design" },
    { number: 3, startDate: "01/01/2026", endDate: "14/01/2026", goal: "Implement authentication and user management" },
    { number: 4, startDate: "15/01/2026", endDate: "31/01/2026", goal: "Build core feature set for pilot" },
    { number: 5, startDate: "01/02/2026", endDate: "14/02/2026", goal: "Pilot testing and feedback collection" },
    { number: 6, startDate: "15/02/2026", endDate: "28/02/2026", goal: "Pilot refinements and scaling preparation" },
    { number: 7, startDate: "01/03/2026", endDate: "14/03/2026", goal: "Production deployment and monitoring setup" },
    { number: 8, startDate: "15/03/2026", endDate: "31/03/2026", goal: "Team onboarding and integration phase 1" },
    { number: 9, startDate: "01/04/2026", endDate: "14/04/2026", goal: "Integration phase 2 and training rollout" },
    { number: 10, startDate: "15/04/2026", endDate: "30/04/2026", goal: "Full organization deployment" },
    { number: 11, startDate: "01/05/2026", endDate: "14/05/2026", goal: "Performance tuning and bug fixes" },
    { number: 12, startDate: "15/05/2026", endDate: "31/05/2026", goal: "Final optimization and handover" }
  ];

  // === 5 KEY MILESTONES ===
  const milestones: GanttMilestone[] = [
    {
      name: "Project Kickoff",
      date: "01/12/2025",
      type: "gate",
      description: "Official project start with stakeholder alignment"
    },
    {
      name: "Pilot Go-Live",
      date: "15/01/2026",
      type: "release",
      description: "Pilot environment ready for user testing"
    },
    {
      name: "Pilot Review Gate",
      date: "28/02/2026",
      type: "decision",
      description: "Go/No-Go decision for full rollout based on pilot results"
    },
    {
      name: "Production Release",
      date: "01/03/2026",
      type: "release",
      description: "Production deployment begins"
    },
    {
      name: "Project Closure",
      date: "31/05/2026",
      type: "gate",
      description: "Final handover and project completion"
    }
  ];

  return (
    <DashboardLayout>
      <DashboardPage
        title="Gantt Chart Demo"
        description="Test page demonstrating timeline visualization with sample agile project data"
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Gantt Demo" }
        ]}
      >
        <div className="space-y-6">
          {/* Project Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Project Overview: Digital Transformation Initiative
              </CardTitle>
              <CardDescription>
                6-month agile delivery across 4 phases, 12 sprints, and 5 key milestones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    Duration
                  </div>
                  <p className="text-2xl font-semibold">6 months</p>
                  <p className="text-xs text-muted-foreground">Dec 2025 - May 2026</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Layers className="h-4 w-4" />
                    Delivery Phases
                  </div>
                  <p className="text-2xl font-semibold">4 phases</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    <Badge variant="outline">Prepare</Badge>
                    <Badge variant="outline">Pilot</Badge>
                    <Badge variant="outline">Scale</Badge>
                    <Badge variant="outline">Stabilize</Badge>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Flag className="h-4 w-4" />
                    Sprint Cadence
                  </div>
                  <p className="text-2xl font-semibold">12 sprints</p>
                  <p className="text-xs text-muted-foreground">2-week sprint cycles</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Gantt Chart Visualization */}
          <InteractiveGanttChart
            title="Agile Delivery Timeline"
            description="Interactive timeline showing phases, sprints, and milestones. Click elements for details!"
            phases={phases}
            sprints={sprints}
            milestones={milestones}
            startDate={projectStart}
            endDate={projectEnd}
          />

          {/* Component Usage Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Component Usage</CardTitle>
              <CardDescription>
                How to use the GanttChart component in your reports
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">In ThesysRenderer:</h3>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
{`{
  component: "GanttChart",
  props: {
    title: "Project Timeline & Milestones",
    description: "6-month agile rollout plan",
    phases: [
      {
        name: "Prepare & Plan",
        startDate: "01/12/2025",
        endDate: "31/12/2025",
        description: "Setup and planning",
        deliverables: ["Charter", "Architecture"]
      }
    ],
    sprints: [
      {
        number: 1,
        startDate: "01/12/2025",
        endDate: "14/12/2025",
        goal: "Environment setup"
      }
    ],
    milestones: [
      {
        name: "Kickoff",
        date: "01/12/2025",
        type: "gate",
        description: "Project start"
      }
    ]
  }
}`}
                </pre>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Milestone Types:</h3>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">gate</Badge>
                  <Badge variant="outline">release</Badge>
                  <Badge variant="outline">review</Badge>
                  <Badge variant="outline">decision</Badge>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Date Formats Supported:</h3>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>ISO format: <code className="bg-muted px-1 rounded">2025-12-01</code></li>
                  <li>UK format: <code className="bg-muted px-1 rounded">01/12/2025</code></li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
