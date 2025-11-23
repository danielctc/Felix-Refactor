import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { cn } from "@/lib/utils";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { WizardFavoriteButton } from "@/features/custom-wizards";

interface ReportTemplateCardProps {
  title: string;
  description: string;
  type: 'quick-start' | 'custom-wizard' | 'report-type';
  reportType?: string;
  iconName?: string;
  tags: string[];
  isFeatured?: boolean;
  isComingSoon?: boolean;
  onClick?: () => void;
  template?: any; // Add template prop for wizard ID
}

const getIcon = (iconName?: string) => {
  if (!iconName) return <Icons.FileText className="h-6 w-6" />;
  const IconComponent = (Icons as any)[iconName];
  return IconComponent ? <IconComponent className="h-6 w-6" /> : <Icons.FileText className="h-6 w-6" />;
};

export function ReportTemplateCard({
  title,
  description,
  type,
  reportType,
  iconName,
  tags,
  isFeatured = false,
  isComingSoon = false,
  onClick,
  template,
}: ReportTemplateCardProps) {
  const identity = reportType ? getReportTypeIdentity(reportType) : null;
  
  // Map report types to contextual images
  const reportTypeImages: Record<string, string> = {
    comparison: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop&auto=format",
    vendor: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=200&fit=crop&auto=format",
    technology: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=200&fit=crop&auto=format",
    practice: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop&auto=format",
  };
  
  // Truncate long descriptions
  const truncatedDescription = description.length > 120 
    ? `${description.substring(0, 120)}...` 
    : description;
  
  const cardClasses = cn(
    "group relative h-full transition-all duration-300",
    "hover:shadow-xl hover:scale-[1.02] hover:border-primary/50",
    isComingSoon && "opacity-60 cursor-not-allowed hover:scale-100",
    isFeatured && "border-primary/30 bg-gradient-to-br from-primary/5 to-background"
  );

  const iconBgClasses = identity 
    ? cn("p-3 rounded-xl transition-all duration-300 group-hover:scale-110")
    : "p-3 bg-primary/10 rounded-xl transition-all duration-300 group-hover:scale-110";

  const iconBgStyle = identity ? {
    background: `linear-gradient(135deg, hsl(${identity.colors.dark.primary} / 0.15) 0%, hsl(${identity.colors.dark.secondary} / 0.15) 100%)`,
  } : undefined;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // Prevent form submission
    e.stopPropagation(); // Stop event bubbling
    console.log('[ReportTemplateCard] Button clicked:', title);
    if (isComingSoon) {
      console.log('[ReportTemplateCard] Blocked - Coming soon');
      return;
    }
    if (onClick) {
      console.log('[ReportTemplateCard] Calling onClick handler');
      onClick();
    } else {
      console.log('[ReportTemplateCard] WARNING: No onClick handler provided');
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={isComingSoon}
      className="w-full text-left focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg"
      type="button"
    >
      <Card className={cardClasses}>
      {/* Hero section with contextual image */}
      {reportType && reportTypeImages[reportType] && (
        <div className="relative h-24 overflow-hidden">
          <img 
            src={reportTypeImages[reportType]} 
            alt={`${title} visual`}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/60" />
          
          {/* Icon overlay */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div 
              className="rounded-xl p-3 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
              style={{ 
                background: 'rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
              }}
            >
              <div className="text-white drop-shadow-lg">
                {getIcon(iconName)}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {isFeatured && (
        <div className="absolute -top-2 -right-2 z-10">
          <Badge variant="default" className="shadow-sm text-xs">
            <Icons.Star className="h-3 w-3 mr-1 fill-current" />
            Featured
          </Badge>
        </div>
      )}
      
      <CardHeader className="space-y-3 pb-3">
        <div className="flex items-start gap-3">
          {!reportTypeImages[reportType || ''] && (
            <div className={iconBgClasses} style={iconBgStyle}>
              {getIcon(iconName)}
            </div>
          )}
          <div className="flex-1 space-y-1.5 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors leading-tight">
                {title}
              </CardTitle>
              {template && type === 'custom-wizard' && (
                <WizardFavoriteButton wizardId={template.id} className="shrink-0" />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {type === 'custom-wizard' && (
                <Badge variant="secondary" className="text-xs">
                  <Icons.Sparkles className="h-3 w-3 mr-1" />
                  Custom Wizard
                </Badge>
              )}
              {tags.slice(0, 2).map((tag, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {isComingSoon && (
                <Badge variant="outline" className="text-xs border-muted">
                  Coming Soon
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <CardDescription className="line-clamp-2 text-xs leading-relaxed">
          {truncatedDescription}
        </CardDescription>
      </CardContent>

        {/* Hover effect pattern */}
        {identity && (
          <div 
            className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-300 pointer-events-none rounded-lg"
            style={{
              background: identity.gradients.dark.card,
            }}
          />
        )}
      </Card>
    </button>
  );
}
