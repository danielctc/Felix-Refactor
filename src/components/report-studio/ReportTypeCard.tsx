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

  const PatternComponent = {
    grid: TechGridPattern,
    dots: DotsPattern,
    geometric: GeometricPattern,
    split: SplitPattern,
    waves: DotsPattern, // Fallback to dots
  }[identity.imagery.pattern];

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
      {/* Full card animated background */}
      {AnimatedBackground && (
        <div className="absolute inset-0 opacity-60">
          <AnimatedBackground />
        </div>
      )}
      {/* Hero section */}
      <div 
        className="relative h-32 overflow-hidden z-10"
        style={{ background: AnimatedBackground ? 'transparent' : gradient }}
      >
        {!AnimatedBackground && (
          <>
            {/* Background image if available and no animated background */}
            {asset?.image_url && (
              <div className="absolute inset-0">
                <img 
                  src={asset.image_url} 
                  alt={`${name} visual`}
                  className="h-full w-full object-cover"
                  style={{ opacity: isDark ? 0.7 : 0.8 }}
                />
                {/* Overlay gradient for text readability */}
                <div 
                  className="absolute inset-0"
                  style={{ 
                    background: `linear-gradient(135deg, hsl(${colors.primary} / 0.3) 0%, hsl(${colors.secondary} / 0.2) 100%)`
                  }}
                />
              </div>
            )}
            
            {/* Pattern overlay (subtle) */}
            <div className="absolute inset-0" style={{ opacity: asset?.image_url ? 0.3 : 1 }}>
              <PatternComponent color={`hsl(${colors.primary})`} opacity={isDark ? 0.15 : 0.1} />
            </div>
          </>
        )}
        
        {/* Icon */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div 
            className="rounded-2xl p-4 backdrop-blur-md transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: AnimatedBackground 
                ? 'rgba(0, 0, 0, 0.5)' 
                : (asset?.image_url ? 'rgba(0, 0, 0, 0.3)' : heroGradient),
              boxShadow: `0 8px 32px hsl(${colors.primary} / 0.4)`,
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
        <CardDescription className="text-sm leading-relaxed">
          {description}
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
