import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProcessReportChartsButton } from "@/components/ProcessReportChartsButton";
import { CategorySelector } from "@/features/reports/CategorySelector";
import { Eye, FileText, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUserRole } from "@/hooks/useUserRole";

type ResearchReport = {
  id: string;
  title: string;
  question: string;
  status: string;
  report_category?: string;
  created_at: string;
  source?: string;
  is_public?: boolean;
  thumbnail_url?: string;
};

interface ResearchReportCardProps {
  report: ResearchReport;
  onUpdate?: () => void;
}

const categoryConfig: Record<string, { label: string; gradient: string; icon?: string; imageUrl?: string }> = {
  "markets-finance": {
    label: "MARKETS & FINANCE",
    gradient: "from-blue-500/20 via-cyan-500/10 to-blue-500/5",
    imageUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&h=200&fit=crop&auto=format",
  },
  "companies-products": {
    label: "COMPANIES & PRODUCTS",
    gradient: "from-green-500/20 via-emerald-500/10 to-green-500/5",
    imageUrl: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=200&fit=crop&auto=format",
  },
  "history-society": {
    label: "HISTORY & SOCIETY",
    gradient: "from-purple-500/20 via-pink-500/10 to-purple-500/5",
    imageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=200&fit=crop&auto=format",
  },
  healthcare: {
    label: "HEALTHCARE",
    gradient: "from-red-500/20 via-rose-500/10 to-red-500/5",
    imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=200&fit=crop&auto=format",
  },
  "compliance-regulatory": {
    label: "COMPLIANCE & REGULATORY",
    gradient: "from-orange-500/20 via-amber-500/10 to-orange-500/5",
    imageUrl: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400&h=200&fit=crop&auto=format",
  },
  "science-technology": {
    label: "SCIENCE & TECHNOLOGY",
    gradient: "from-teal-500/20 via-blue-500/10 to-teal-500/5",
    imageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=200&fit=crop&auto=format",
  },
  miscellaneous: {
    label: "MISCELLANEOUS",
    gradient: "from-gray-500/20 via-slate-500/10 to-gray-500/5",
    imageUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop&auto=format",
  },
};

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  completed: "default",
  running: "secondary",
  queued: "outline",
  failed: "destructive",
};

export function ResearchReportCard({ report, onUpdate }: ResearchReportCardProps) {
  const category = categoryConfig[report.report_category || "miscellaneous"];
  const { data: roleData } = useUserRole();
  const isAdmin = roleData?.isAdmin || false;

  return (
    <div className="group rounded-xl border bg-card shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
      {/* Status Badge - Absolute Position */}
      <div className="absolute top-4 right-4 z-10">
        <Badge variant={statusVariant[report.status] ?? "outline"} className="shadow-md">
          {report.status}
        </Badge>
      </div>

      {/* Category Badge */}
      <div className="p-4 pb-0">
        <Badge variant="outline" className="font-semibold tracking-wide">
          {category.label}
        </Badge>
      </div>

      {/* Thumbnail with gradient or image */}
      {report.thumbnail_url ? (
        <img 
          src={report.thumbnail_url} 
          alt={report.title}
          className="mx-4 mt-3 rounded-lg h-48 w-full object-cover border border-border/50 group-hover:scale-105 transition-transform duration-300"
        />
      ) : category.imageUrl ? (
        <img 
          src={category.imageUrl} 
          alt={category.label}
          className="mx-4 mt-3 rounded-lg h-48 w-full object-cover border border-border/50 group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div
          className={cn(
            "mx-4 mt-3 rounded-lg h-48 w-full flex items-center justify-center text-6xl bg-gradient-to-br",
            category.gradient,
            "border border-border/50 group-hover:scale-105 transition-transform duration-300"
          )}
        >
          {category.icon}
        </div>
      )}

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="text-lg font-semibold line-clamp-2 group-hover:text-primary transition-colors">
            {report.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{report.question}</p>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2">
          {isAdmin && report.source === "imported" && (
            <Badge variant="secondary" className="text-xs">
              <FileText className="h-3 w-3 mr-1" />
              Imported
            </Badge>
          )}
          {report.is_public && (
            <Badge variant="outline" className="text-xs">
              <Globe className="h-3 w-3 mr-1" />
              Public
            </Badge>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t space-y-3">
          <div className="text-xs text-muted-foreground">
            Created {new Date(report.created_at).toLocaleDateString("en-GB")}
          </div>
          
          {/* Admin category selector */}
          {isAdmin && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <CategorySelector 
                reportId={report.id} 
                currentCategory={report.report_category}
                onSuccess={onUpdate}
              />
            </div>
          )}
          
          <div className="flex items-center gap-2">
            {report.status === "completed" && (
              <ProcessReportChartsButton reportId={report.id} onSuccess={onUpdate} />
            )}
            <Button asChild variant="ghost" size="sm" className="ml-auto">
              <Link to={`/premium/deep-research/${report.id}`} className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {report.status === "completed" ? "View report" : "View status"}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
