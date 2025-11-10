import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle2, XCircle } from "lucide-react";
import { Link } from "react-router-dom";

interface BentoComponent {
  id: string;
  label: string;
  route: string;
  order: number;
  gridSpan: string;
  hasContent: boolean;
  contentType: 'hero' | 'image' | 'cards' | 'analytics' | 'ad' | 'reports' | 'templates' | 'links';
  description: string;
  editRoute?: string;
}

const bentoComponents: BentoComponent[] = [
  {
    id: 'hero-welcome',
    label: 'Hero Welcome',
    route: '/home',
    order: 1,
    gridSpan: 'lg:col-span-7 lg:row-span-2',
    hasContent: true,
    contentType: 'hero',
    description: 'Main dashboard hero with welcome message and video guide trigger',
    editRoute: '/admin/settings'
  },
  {
    id: 'hero-video',
    label: 'Hero Video/Image',
    route: '/home',
    order: 2,
    gridSpan: 'lg:col-span-5 lg:row-span-2',
    hasContent: true,
    contentType: 'image',
    description: 'Primary hero artwork or video with analyst walkthrough caption',
    editRoute: '/admin/settings'
  },
  {
    id: 'evidence-runway',
    label: 'Evidence Runway Image',
    route: '/home',
    order: 3,
    gridSpan: 'lg:col-span-5',
    hasContent: true,
    contentType: 'image',
    description: 'Secondary imagery showcasing evidence tracking features',
    editRoute: '/admin/settings'
  },
  {
    id: 'quick-start-templates',
    label: 'Quick Start Templates',
    route: '/home',
    order: 4,
    gridSpan: 'lg:col-span-7 lg:row-span-2',
    hasContent: true,
    contentType: 'templates',
    description: 'Featured quick start templates and report type shortcuts',
    editRoute: '/admin/quick-start-templates'
  },
  {
    id: 'analyst-pick',
    label: 'Analyst Pick Reports',
    route: '/home',
    order: 5,
    gridSpan: 'lg:col-span-7',
    hasContent: true,
    contentType: 'reports',
    description: 'Curated featured reports marked as analyst picks',
    editRoute: '/reports'
  },
  {
    id: 'analytics-snapshot',
    label: 'Analytics Snapshot',
    route: '/home',
    order: 6,
    gridSpan: 'lg:col-span-5',
    hasContent: true,
    contentType: 'analytics',
    description: 'Workspace activity metrics and report generation trends',
    editRoute: '/admin/analytics'
  },
  {
    id: 'community-pick',
    label: 'Community Pick Reports',
    route: '/home',
    order: 7,
    gridSpan: 'lg:col-span-7',
    hasContent: true,
    contentType: 'reports',
    description: 'Community-selected featured reports',
    editRoute: '/reports'
  },
  {
    id: 'getting-started',
    label: 'Getting Started Resources',
    route: '/home',
    order: 8,
    gridSpan: 'lg:col-span-5',
    hasContent: true,
    contentType: 'links',
    description: 'Quick access links to main app sections and documentation',
  },
  {
    id: 'recent-reports',
    label: 'Recent Reports',
    route: '/home',
    order: 9,
    gridSpan: 'lg:col-span-7',
    hasContent: true,
    contentType: 'reports',
    description: 'Recently created reports from workspace',
    editRoute: '/reports'
  },
  {
    id: 'partner-spotlight',
    label: 'Partner Spotlight Ad',
    route: '/home',
    order: 10,
    gridSpan: 'lg:col-span-5',
    hasContent: true,
    contentType: 'ad',
    description: 'Sponsored partner advertisement placement',
    editRoute: '/admin/advertisements'
  }
];

const contentTypeColors: Record<BentoComponent['contentType'], string> = {
  hero: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  image: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  cards: 'bg-green-500/10 text-green-400 border-green-500/20',
  analytics: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  ad: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  reports: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  templates: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  links: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
};

const AdminBentoManagement = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Bento component management"
        description="Overview of all bento layout components on the dashboard with content status and edit links."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Bento Management" },
        ]}
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dashboard Layout Overview</CardTitle>
              <CardDescription>
                The dashboard uses a bento-grid layout with 10 distinct components. Each component has a unique ID (data-bento attribute) for easy identification in dev tools.
              </CardDescription>
            </CardHeader>
          </Card>

          <div className="grid gap-4">
            {bentoComponents.map((component) => (
              <Card key={component.id} className="hover:border-primary/50 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="font-mono text-xs">
                          BENTO-{component.order.toString().padStart(2, '0')}
                        </Badge>
                        <Badge variant="outline" className={contentTypeColors[component.contentType]}>
                          {component.contentType}
                        </Badge>
                        {component.hasContent ? (
                          <div className="flex items-center gap-1 text-sm text-green-400">
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-xs">Active</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <XCircle className="h-4 w-4" />
                            <span className="text-xs">Empty</span>
                          </div>
                        )}
                      </div>
                      <CardTitle className="text-xl">{component.label}</CardTitle>
                      <CardDescription>{component.description}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={component.route}>
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View
                        </Link>
                      </Button>
                      {component.editRoute && (
                        <Button variant="default" size="sm" asChild>
                          <Link to={component.editRoute}>
                            Edit Content
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                    <span className="font-mono bg-muted/50 px-2 py-1 rounded">
                      data-bento="{component.id}"
                    </span>
                    <span className="bg-muted/50 px-2 py-1 rounded">
                      Order: {component.order}
                    </span>
                    <span className="bg-muted/50 px-2 py-1 rounded">
                      Grid: {component.gridSpan}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-lg">Development Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <strong className="text-foreground">Finding components in dev tools:</strong>
                <p className="text-muted-foreground mt-1">
                  Open browser DevTools and search for <code className="bg-muted px-1.5 py-0.5 rounded">data-bento</code> to locate any bento component quickly.
                </p>
              </div>
              <div>
                <strong className="text-foreground">Empty components:</strong>
                <p className="text-muted-foreground mt-1">
                  Components marked as "Empty" are placeholders ready for content. Use the edit links to populate them.
                </p>
              </div>
              <div>
                <strong className="text-foreground">Layout consistency:</strong>
                <p className="text-muted-foreground mt-1">
                  Gap spacing is controlled by the grid container: <code className="bg-muted px-1.5 py-0.5 rounded">gap-4 md:gap-6</code>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminBentoManagement;
