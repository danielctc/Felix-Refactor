import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { TechGridPattern, DotsPattern, GeometricPattern, SplitPattern } from "./patterns";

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
      {/* Hero section with gradient and pattern */}
      <div 
        className="relative h-32 overflow-hidden"
        style={{ background: gradient }}
      >
        <PatternComponent color={`hsl(${colors.primary})`} opacity={isDark ? 0.15 : 0.1} />
        
        {/* Icon */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div 
            className="rounded-2xl p-4 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: heroGradient,
              boxShadow: `0 8px 32px hsl(${colors.primary} / 0.3)`,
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
            className="absolute right-3 top-3 shadow-lg"
          >
            Coming Soon
          </Badge>
        )}
      </div>

      {/* Content */}
      <CardHeader className="pb-3">
        <CardTitle className="text-xl">{name}</CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent>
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
