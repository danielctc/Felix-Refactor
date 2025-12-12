import { Link } from "react-router-dom";
import { FileText, Zap, TrendingUp, Sparkles, Crown, Lock, CheckCircle2, Users, Bell, FileSearch, Globe } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { ReportsGrid } from "@/features/reports/ReportsGrid";
import { ProcessingReportsSection } from "@/features/reports/ProcessingReportsSection";
import { QuickGenerateCard } from "@/components/reports/QuickGenerateCard";
import { useNavigate } from "react-router-dom";
import { REPORT_TYPE_WIZARD_MAPPING } from "@/features/report-wizard/reportTypeWizardMapping";
import { useWizardTemplates } from "@/features/custom-wizards";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { usePublicPremiumReports } from "@/features/reports/usePublicPremiumReports";
import { useDashboardAuth } from "@/features/dashboards/auth";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import heroOfficeScene from "@/assets/hero-office-scene.jpg";
import workflowOfficeScene from "@/assets/workflow-office-scene.jpg";

const MAIN_REPORT_TYPES = [
  {
    id: "comparison",
    name: "Comparison Report",
    description: "Compare multiple technologies, vendors, or solutions side-by-side with detailed analysis.",
    examples: ["Tech Stack Comparison", "Vendor Selection", "Platform Evaluation"],
    slug: REPORT_TYPE_WIZARD_MAPPING.comparison
  },
  {
    id: "vendor",
    name: "Vendor Assessment",
    description: "Deep dive into a specific vendor's capabilities, market position, and offerings.",
    examples: ["Vendor Due Diligence", "Partner Evaluation", "Supplier Analysis"],
    slug: REPORT_TYPE_WIZARD_MAPPING.vendor
  },
  {
    id: "technology",
    name: "Technology Analysis",
    description: "Comprehensive analysis of a technology, including adoption trends and recommendations.",
    examples: ["Tech Feasibility", "Adoption Readiness", "Technology Roadmap"],
    slug: REPORT_TYPE_WIZARD_MAPPING.technology
  },
  {
    id: "practice",
    name: "Practice Assessment",
    description: "Evaluate business practices, processes, and methodologies for optimization.",
    examples: ["Process Audit", "Practice Maturity", "Capability Assessment"],
    slug: REPORT_TYPE_WIZARD_MAPPING.practice
  }
];

const PREMIUM_FEATURES = [
  {
    id: "deep-research",
    name: "Deep Research",
    description: "Ultra-processor research reports with chart-ready outputs and comprehensive analysis.",
    icon: FileSearch,
    route: "/premium/deep-research",
    features: [
      "Ultra-processor engine",
      "Chart-ready data exports",
      "Custom time focus",
      "Audience targeting",
    ],
  },
  {
    id: "prospects",
    name: "Enriched Prospects",
    description: "FindAll-powered prospect discovery with automatic enrichment and company insights.",
    icon: Users,
    route: "/premium/prospects",
    features: [
      "AI-powered discovery",
      "Auto-enrichment",
      "Sector classification",
      "Funding data",
    ],
  },
  {
    id: "monitors",
    name: "Topic Monitoring",
    description: "Real-time tracking of topics, trends, and market developments with alerts.",
    icon: Bell,
    route: "/premium/monitors",
    features: [
      "Real-time alerts",
      "Custom frequencies",
      "Event aggregation",
      "Source citations",
    ],
  },
  {
    id: "enrichment",
    name: "Lead Enrichment",
    description: "Bulk lead enrichment with company data, contact details, and firmographic information.",
    icon: Zap,
    route: "/premium/lead-enrichment",
    features: [
      "Bulk processing",
      "Contact discovery",
      "Firmographic data",
      "CSV import/export",
    ],
  },
];

function MyReportsContent() {
  const navigate = useNavigate();
  const { data: premiumStatus } = usePremiumStatus();
  const userIsPremium = premiumStatus?.isPremium ?? false;

  // Fetch all templates
  const { data: allTemplates = [], isPending: loadingTemplates } = useWizardTemplates({
    sort_by: 'name'
  });

  // Fetch public premium reports
  const { data: publicPremiumReports = [], isPending: loadingPublicReports } = usePublicPremiumReports();
  const { isAdmin } = useDashboardAuth();
  const EXCLUDED_SLUGS = [
    REPORT_TYPE_WIZARD_MAPPING.comparison,
    REPORT_TYPE_WIZARD_MAPPING.vendor,
    REPORT_TYPE_WIZARD_MAPPING.technology,
    REPORT_TYPE_WIZARD_MAPPING.practice,
  ];

  const specializedTemplates = allTemplates.filter(
    template => !EXCLUDED_SLUGS.includes(template.slug)
  );

  const handleReportTypeClick = (slug: string) => {
    navigate(`/reports/new?wizardSlug=${slug}`);
  };

  const handleTemplateClick = (template: any) => {
    navigate(`/reports/new?wizardSlug=${template.slug}`);
  };

  return (
    <DashboardPage
      title="My Reports"
      description="Create guided reports, use quick start templates, or view your generated reports"
    >
      {/* Decorative background images - top right corner */}
      <div className="fixed top-20 right-0 w-1/3 h-1/3 pointer-events-none overflow-hidden opacity-0 animate-fade-in z-0" style={{ animationDelay: '200ms', animationFillMode: 'forwards' }}>
        <img 
          src={heroOfficeScene} 
          alt="" 
          className="absolute -top-10 -right-10 w-80 h-80 object-cover rounded-3xl opacity-15 animate-float"
          style={{ animationDuration: '8s', animationDelay: '0s' }}
        />
        <img 
          src={workflowOfficeScene} 
          alt="" 
          className="absolute top-32 right-10 w-64 h-64 object-cover rounded-3xl opacity-10 animate-float"
          style={{ animationDuration: '10s', animationDelay: '1s' }}
        />
      </div>
      
      <div className="space-y-12 relative z-10">
        {/* Quick Generate Section - Admin Only */}
        {isAdmin && (
          <section>
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-bold">Quick Generate</h2>
                    <Badge variant="secondary" className="ml-2 bg-gradient-to-r from-emerald-400 to-teal-500 text-white">
                      Fast
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    Generate a complete report in seconds with one-shot AI generation
                  </p>
                </div>
                <QuickGenerateCard />
              </div>
              
              <div>
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-muted-foreground" />
                    <h3 className="text-lg font-semibold text-muted-foreground">Or use guided builds</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Multi-step wizards for more control
                  </p>
                </div>
                <div className="grid gap-3">
                  {MAIN_REPORT_TYPES.slice(0, 2).map((type) => (
                    <Card 
                      key={type.id} 
                      className="cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => handleReportTypeClick(type.slug)}
                    >
                      <CardHeader className="p-4">
                        <CardTitle className="text-sm">{type.name}</CardTitle>
                        <CardDescription className="text-xs line-clamp-1">{type.description}</CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs text-muted-foreground"
                    onClick={() => {
                      const section = document.getElementById('guided-builds');
                      section?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    View all guided builds →
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Section 1: Guided Report Builds */}
        <section id="guided-builds">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold">Guided Report Builds</h2>
            </div>
            <p className="text-muted-foreground">
              Start with our four main report types for comprehensive analysis
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {MAIN_REPORT_TYPES.map((type) => (
              <ReportTypeCard
                key={type.id}
                id={type.id}
                name={type.name}
                description={type.description}
                examples={type.examples}
                onClick={() => handleReportTypeClick(type.slug)}
              />
            ))}
          </div>
        </section>

        {/* Section 2: Specialised Report Templates */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              <h2 className="text-2xl font-bold">Specialised Report Templates</h2>
            </div>
            <p className="text-muted-foreground">
              Pre-configured wizards for specific use cases and industries
            </p>
          </div>
          {loadingTemplates ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full mt-2" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-10 bg-muted rounded" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : specializedTemplates.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {specializedTemplates.map((template) => (
                <ReportTypeCard
                  key={template.id}
                  id={template.id}
                  name={template.name}
                  description={template.description}
                  examples={template.tags?.slice(0, 3) || []}
                  onClick={() => handleTemplateClick(template)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  No specialised templates available yet
                </p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Section 3: Free Premium Reports */}
        {publicPremiumReports.length > 0 && (
          <section>
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <FileSearch className="h-5 w-5 text-emerald-500" />
                <h2 className="text-2xl font-bold">Free Premium Reports</h2>
                <Badge 
                  variant="secondary" 
                  className="ml-2 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500 text-white border-0 shadow-lg animate-pulse"
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  Free Access
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Explore our curated collection of publicly available deep research reports
              </p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {publicPremiumReports.map((report) => {
                const summary = report.output_data?.summary || 
                  report.output_data?.markdown?.slice(0, 150) || 
                  "No summary available";
                const timeAgo = formatDistanceToNow(new Date(report.created_at), { addSuffix: true });
                
                return (
                  <Card
                    key={report.id}
                    className="group relative overflow-hidden border-2 border-emerald-200 hover:border-emerald-400 cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1"
                    onClick={() => navigate(`/premium/deep-research/${report.id}`)}
                  >
                    {/* Animated gradient background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 opacity-50" />
                    
                    {/* Sparkle effect on hover */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -translate-x-full group-hover:translate-x-full transition-all duration-1000" />
                    
                    <CardHeader className="relative z-10">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Badge 
                          className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 shadow-md"
                        >
                          <Crown className="h-3 w-3 mr-1" />
                          Premium
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <Globe className="h-3 w-3 mr-1" />
                          Public
                        </Badge>
                      </div>
                      <CardTitle className="text-lg line-clamp-2 group-hover:text-emerald-600 transition-colors">
                        {report.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                        {summary}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{timeAgo}</span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/premium/deep-research/${report.id}`);
                          }}
                        >
                          View Report →
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 4: Premium Features */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="h-5 w-5 text-amber-500" />
              <h2 className="text-2xl font-bold">Premium Features</h2>
              <Badge variant="secondary" className="ml-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white">
                Premium
              </Badge>
            </div>
            <p className="text-muted-foreground">
              Advanced research and analytics tools available with premium access
            </p>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PREMIUM_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.id}
                  className={cn(
                    "relative overflow-hidden border-2 transition-all",
                    !userIsPremium && "opacity-60 cursor-not-allowed border-muted",
                    userIsPremium && "hover:shadow-lg cursor-pointer border-amber-200"
                  )}
                  onClick={() => userIsPremium && navigate(feature.route)}
                >
                  {!userIsPremium && (
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-orange-500/10 backdrop-blur-[1px] z-10 flex items-center justify-center">
                      <Badge className="bg-amber-500 text-white">
                        <Lock className="h-3 w-3 mr-1" />
                        Premium Only
                      </Badge>
                    </div>
                  )}
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Icon className="h-8 w-8 text-amber-500" />
                      {userIsPremium && (
                        <Badge variant="outline" className="text-xs">Active</Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">{feature.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {feature.description}
                    </p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      {feature.features.map((f, i) => (
                        <li key={i} className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {!userIsPremium && (
            <div className="mt-6 p-6 rounded-lg border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-full bg-amber-500/10">
                  <Crown className="h-6 w-6 text-amber-500" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold mb-2">Unlock Premium Features</h3>
                  <p className="text-muted-foreground mb-4">
                    Get access to deep research reports, enriched prospect lists, topic monitoring, and bulk lead enrichment.
                  </p>
                  <Button 
                    asChild
                    className="bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600"
                  >
                    <a href="mailto:success@disruptive.live?subject=Premium%20Access%20Request&body=Hi%2C%0A%0AI%20would%20like%20to%20request%20premium%20access%20to%20unlock%20advanced%20features.%0A%0AThank%20you!">
                      Upgrade to Premium
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          )}
         </section>

        {/* Section 5: Processing & Failed Reports */}
        <section>
          <ProcessingReportsSection />
        </section>

        {/* Section 6: Your Generated Reports */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-5 w-5 text-accent" />
              <h2 className="text-2xl font-bold">Your Generated Reports</h2>
            </div>
            <p className="text-muted-foreground">
              View, manage, and export your previously generated reports
            </p>
          </div>
          <ReportsGrid />
        </section>
      </div>
    </DashboardPage>
  );
}

export default function MyReports() {
  return (
    <DashboardLayout>
      <MyReportsContent />
    </DashboardLayout>
  );
}
