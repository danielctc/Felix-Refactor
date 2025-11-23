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
  };
  
  // Determine which image to use based on id, or fallback
  const getContextualImage = () => {
    // Direct ID match
    if (reportTypeImages[id]) return reportTypeImages[id];
    
    // Check if asset has image
    if (asset?.image_url) return asset.image_url;
    
    // For specialized templates, try to infer from name/description
    const nameLower = name.toLowerCase();
    if (nameLower.includes('accountancy') || nameLower.includes('accounting')) {
      return reportTypeImages.accounting;
    }
    if (nameLower.includes('agile') || nameLower.includes('scrum')) {
      return reportTypeImages.agile;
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
