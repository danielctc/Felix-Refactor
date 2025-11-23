import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useReportTypeAsset } from "@/features/report-types/hooks";
import { TechGridPattern, DotsPattern, GeometricPattern, SplitPattern } from "./patterns";
import { BlueTealBackground } from "@/components/ui/animated-backgrounds/BlueTealBackground";
import { PurplePinkBackground } from "@/components/ui/animated-backgrounds/PurplePinkBackground";
import { GoldOrangeBackground } from "@/components/ui/animated-backgrounds/GoldOrangeBackground";

interface ReportTypeCardProps {
  id: string;
  name: string;
  description: string;
  examples: string[];
  isSelected?: boolean;
  isComingSoon?: boolean;
  onClick?: () => void;
}

export function ReportTypeCard({
  id,
  name,
  description,
  examples,
  isSelected,
  isComingSoon,
  onClick,
}: ReportTypeCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const identity = getReportTypeIdentity(id);
  const Icon = identity.icon;
  const { data: asset } = useReportTypeAsset(id);
  
  const colors = isDark ? identity.colors.dark : identity.colors.light;
  const gradient = isDark ? identity.gradients.dark.card : identity.gradients.light.card;
  const heroGradient = isDark ? identity.gradients.dark.hero : identity.gradients.light.hero;
  
  // Truncate long descriptions
  const truncatedDescription = description.length > 120 
    ? `${description.substring(0, 120)}...` 
    : description;

  const PatternComponent = {
    grid: TechGridPattern,
    dots: DotsPattern,
    geometric: GeometricPattern,
    split: SplitPattern,
    waves: DotsPattern, // Fallback to dots
  }[identity.imagery.pattern];

  // Map report types to contextual images
  const reportTypeImages: Record<string, string> = {
    comparison: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop&auto=format",
    vendor: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=200&fit=crop&auto=format",
    technology: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=200&fit=crop&auto=format",
    practice: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop&auto=format",
    // Specialized category mappings
    accounting: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&h=200&fit=crop&auto=format",
    agile: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop&auto=format",
    cloud: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=200&fit=crop&auto=format",
    security: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=400&h=200&fit=crop&auto=format",
    infrastructure: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=200&fit=crop&auto=format",
    data: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop&auto=format",
    analytics: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=200&fit=crop&auto=format",
    strategy: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=200&fit=crop&auto=format",
    compliance: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400&h=200&fit=crop&auto=format",
    migration: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=200&fit=crop&auto=format",
    devops: "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=400&h=200&fit=crop&auto=format",
  };
  
  // Determine which image to use based on id, or fallback
  const getContextualImage = () => {
    // Direct ID match
    if (reportTypeImages[id]) return reportTypeImages[id];
    
    // Check if asset has image
    if (asset?.image_url) return asset.image_url;
    
    // For specialized templates, try to infer from name/description
    const nameLower = name.toLowerCase();
    const descLower = description.toLowerCase();
    const combined = `${nameLower} ${descLower}`;
    
    // Match keywords to images
    if (combined.includes('accountancy') || combined.includes('accounting') || combined.includes('finance')) {
      return reportTypeImages.accounting;
    }
    if (combined.includes('agile') || combined.includes('scrum') || combined.includes('sprint')) {
      return reportTypeImages.agile;
    }
    if (combined.includes('cloud') || combined.includes('repatriation')) {
      return reportTypeImages.cloud;
    }
    if (combined.includes('security') || combined.includes('cyber')) {
      return reportTypeImages.security;
    }
    if (combined.includes('infrastructure') || combined.includes('network')) {
      return reportTypeImages.infrastructure;
    }
    if (combined.includes('data') || combined.includes('database')) {
      return reportTypeImages.data;
    }
    if (combined.includes('analytics') || combined.includes('analysis')) {
      return reportTypeImages.analytics;
    }
    if (combined.includes('strategy') || combined.includes('planning')) {
      return reportTypeImages.strategy;
    }
    if (combined.includes('compliance') || combined.includes('regulation') || combined.includes('audit')) {
      return reportTypeImages.compliance;
    }
    if (combined.includes('migration') || combined.includes('transformation')) {
      return reportTypeImages.migration;
    }
    if (combined.includes('devops') || combined.includes('ci/cd') || combined.includes('deployment')) {
      return reportTypeImages.devops;
    }
    
    // Fallback: Use wizard_type to map to base report type images
    // This ensures all specialized templates get an image even without specific keywords
    const wizardType = identity.id as keyof typeof reportTypeImages;
    if (reportTypeImages[wizardType]) {
      return reportTypeImages[wizardType];
    }
    
    return null;
  };
  
  const contextualImage = getContextualImage();

  // Map report types to animated backgrounds
  // First check if id is one of the main report types
  let AnimatedBackground = {
    comparison: PurplePinkBackground,
    vendor: BlueTealBackground,
    technology: BlueTealBackground,
    practice: GoldOrangeBackground,
  }[id] || null;
  
  // If no match, use the identity's base type or cycle through backgrounds
  if (!AnimatedBackground) {
    const baseType = identity.id || id;
    AnimatedBackground = {
      comparison: PurplePinkBackground,
      vendor: BlueTealBackground,
      technology: BlueTealBackground,
      practice: GoldOrangeBackground,
    }[baseType] || null;
    
    // If still no match, cycle based on name hash for visual variety
    if (!AnimatedBackground) {
      const backgrounds = [BlueTealBackground, PurplePinkBackground, GoldOrangeBackground];
      const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      AnimatedBackground = backgrounds[hash % backgrounds.length];
    }
  }

  return (
    <Card
      className={cn(
        "group relative overflow-hidden transition-all duration-300",
        !isComingSoon && "cursor-pointer hover:-translate-y-1 hover:shadow-2xl",
        isComingSoon && "opacity-60 cursor-not-allowed",
        isSelected && "ring-2 ring-offset-2",
        "h-full"
      )}
      style={{
        ...(isSelected && { 
          borderColor: `hsl(${colors.primary})`,
          '--tw-ring-color': `hsl(${colors.primary})` 
        } as any),
      }}
      onClick={!isComingSoon ? onClick : undefined}
    >
      {/* Hero section with contextual image */}
      <div className="relative h-32 overflow-hidden z-10">
        {/* Contextual image or gradient background */}
        {contextualImage ? (
          <div className="absolute inset-0">
            <img 
              src={contextualImage} 
              alt={`${name} visual`}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {/* Dark overlay gradient for better text readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/60" />
          </div>
        ) : (
          <>
            {/* Full card animated background (fallback) */}
            {AnimatedBackground && (
              <div className="absolute inset-0 opacity-60">
                <AnimatedBackground />
              </div>
            )}
            
            {/* Gradient fallback if no image */}
            {!AnimatedBackground && (
              <div className="absolute inset-0" style={{ background: gradient }}>
                {/* Pattern overlay (subtle) */}
                <div className="absolute inset-0">
                  <PatternComponent color={`hsl(${colors.primary})`} opacity={isDark ? 0.15 : 0.1} />
                </div>
              </div>
            )}
          </>
        )}
        
        {/* Icon overlay */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div 
            className="rounded-2xl p-4 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: contextualImage 
                ? 'rgba(255, 255, 255, 0.2)' 
                : (AnimatedBackground ? 'rgba(0, 0, 0, 0.5)' : heroGradient),
              border: contextualImage ? '1px solid rgba(255, 255, 255, 0.3)' : 'none',
              boxShadow: contextualImage 
                ? '0 8px 32px rgba(0, 0, 0, 0.4)'
                : `0 8px 32px hsl(${colors.primary} / 0.4)`,
            }}
          >
            <Icon 
              className="h-10 w-10 text-white drop-shadow-lg" 
              strokeWidth={1.5}
            />
          </div>
        </div>

        {/* Coming Soon Badge */}
        {isComingSoon && (
          <Badge 
            variant="secondary" 
            className="absolute right-3 top-3 shadow-lg z-20"
          >
            Coming Soon
          </Badge>
        )}
      </div>

      {/* Content */}
      <CardHeader className="pb-3 relative z-10">
        <CardTitle className="text-xl">{name}</CardTitle>
        <CardDescription className="text-sm leading-relaxed line-clamp-2">
          {truncatedDescription}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative z-10">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Examples
          </p>
          <ul className="space-y-1.5">
            {examples.map((example, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span 
                  className="mt-1 h-1.5 w-1.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: `hsl(${colors.primary})` }}
                />
                <span className="text-muted-foreground">{example}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>

      {/* Selection indicator */}
      {isSelected && (
        <div 
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: heroGradient }}
        />
      )}
    </Card>
  );
}
