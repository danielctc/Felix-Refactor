import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  FileText, 
  TrendingUp, 
  Building, 
  History, 
  HeartPulse, 
  Scale, 
  Microscope, 
  MoreHorizontal,
  Search,
  Bell,
  Users
} from "lucide-react";
import "@/styles/landing.css";

const REPORT_CATEGORIES = [
  {
    id: "markets-finance",
    label: "Markets & Investment & Finance",
    icon: TrendingUp,
    description: "Financial analysis, market trends, and investment insights",
    color: "text-emerald-600",
  },
  {
    id: "companies-products",
    label: "Companies & Products",
    icon: Building,
    description: "Company research, product analysis, and competitive intelligence",
    color: "text-blue-600",
  },
  {
    id: "history-society",
    label: "History & Society",
    icon: History,
    description: "Historical context, social trends, and cultural analysis",
    color: "text-purple-600",
  },
  {
    id: "healthcare",
    label: "Healthcare",
    icon: HeartPulse,
    description: "Medical research, healthcare trends, and clinical insights",
    color: "text-red-600",
  },
  {
    id: "compliance-regulatory",
    label: "Compliance & Regulatory",
    icon: Scale,
    description: "Regulatory updates, compliance requirements, and legal analysis",
    color: "text-amber-600",
  },
  {
    id: "science-technology",
    label: "Science & Technology",
    icon: Microscope,
    description: "Scientific discoveries, technological innovations, and R&D insights",
    color: "text-cyan-600",
  },
  {
    id: "miscellaneous",
    label: "Miscellaneous",
    icon: MoreHorizontal,
    description: "General research and cross-domain analysis",
    color: "text-gray-600",
  },
];

const PREMIUM_FEATURES = [
  {
    id: "deep-research",
    title: "Deep Research",
    description: "Comprehensive research reports with inline citations and chart-ready outputs",
    icon: FileText,
    href: "/premium/deep-research",
    color: "text-indigo-600",
  },
  {
    id: "search",
    title: "Semantic Search",
    description: "Advanced web search with excerpts and content extraction",
    icon: Search,
    href: "/premium/search",
    color: "text-violet-600",
  },
  {
    id: "monitors",
    title: "Topic Monitors",
    description: "Continuous monitoring of topics with automatic update notifications",
    icon: Bell,
    href: "/premium/monitors",
    color: "text-pink-600",
  },
  {
    id: "prospects",
    title: "Data Builder",
    description: "Build custom prospect datasets with AI-powered company research and enrichment",
    icon: Users,
    href: "/premium/prospects",
    color: "text-teal-600",
  },
];

export default function Premium() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Premium Features"
        description="Advanced AI-powered research and intelligence tools"
        breadcrumbs={[
          { label: "Premium" },
        ]}
      >
        <div className="space-y-8">
          {/* Premium Features with Gold Styling */}
          <div>
            <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
              Premium Tools
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PREMIUM_FEATURES.map((feature) => (
                <Link key={feature.id} to={feature.href}>
                  <Card className="h-full transition-all hover:shadow-lg border-2 hover:border-amber-400 hover:shadow-amber-200/50 bg-gradient-to-br from-amber-50 to-orange-50/30 hover-lift">
                    <CardHeader>
                      <div className="icon-circle bg-white mb-3">
                        <feature.icon className="h-8 w-8 text-amber-600" />
                      </div>
                      <CardTitle className="text-gray-900">{feature.title}</CardTitle>
                      <CardDescription className="text-gray-600">{feature.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button variant="ghost" className="w-full hover:bg-amber-100 hover:text-amber-700 text-amber-600 font-medium">
                        Launch →
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Report Categories with Purple Gradient Cards */}
          <div>
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Research Categories</h2>
            <p className="text-gray-600 mb-6">
              Deep Research supports comprehensive analysis across multiple domains with inline citations and data-driven insights.
            </p>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {REPORT_CATEGORIES.map((category) => (
                <Card key={category.id} className="card-category hover-lift">
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="icon-circle">
                        <category.icon className={`h-6 w-6 ${category.color}`} />
                      </div>
                      <div>
                        <CardTitle className="text-lg text-white">{category.label}</CardTitle>
                        <CardDescription className="mt-1 text-white/90">
                          {category.description}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
