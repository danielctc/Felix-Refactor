import { cn } from "@/lib/utils";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";

interface ThemedSkeletonProps {
  reportType?: 'technology' | 'vendor' | 'practice' | 'comparison';
  variant?: 'card' | 'hero' | 'stat' | 'chart' | 'text';
  className?: string;
  animate?: boolean;
  style?: React.CSSProperties;
}

/**
 * Themed loading skeleton that matches report type colors and gradients
 * Provides better UX by showing structure while content loads
 */
export function ThemedSkeleton({ 
  reportType = 'technology', 
  variant = 'card',
  className,
  animate = true,
  style 
}: ThemedSkeletonProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const identity = getReportTypeIdentity(reportType);
  const colors = isDark ? identity.colors.dark : identity.colors.light;

  const baseClasses = cn(
    "rounded-md",
    animate && "animate-pulse",
    className
  );

  // Variant-specific renderers
  if (variant === 'card') {
    return (
      <div 
        className={cn("rounded-lg border p-6 space-y-4", className)}
        style={{
          background: `linear-gradient(135deg, ${colors.primary}08, ${colors.accent}05)`,
          borderColor: `${colors.primary}20`,
          ...style
        }}
      >
        <div className="flex items-center gap-3">
          <div 
            className={cn("h-10 w-10 rounded-lg", animate && "animate-pulse")}
            style={{ backgroundColor: `${colors.primary}20` }}
          />
          <div className="flex-1 space-y-2">
            <div 
              className={cn("h-4 w-32 rounded", animate && "animate-pulse")}
              style={{ backgroundColor: `${colors.primary}15` }}
            />
            <div 
              className={cn("h-3 w-48 rounded", animate && "animate-pulse")}
              style={{ backgroundColor: `${colors.accent}10` }}
            />
          </div>
        </div>
        <div className="space-y-2">
          <div 
            className={cn("h-3 w-full rounded", animate && "animate-pulse")}
            style={{ backgroundColor: `${colors.primary}10` }}
          />
          <div 
            className={cn("h-3 w-4/5 rounded", animate && "animate-pulse")}
            style={{ backgroundColor: `${colors.primary}10` }}
          />
        </div>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div 
        className={cn("rounded-xl p-8 space-y-4", className)}
        style={{
          background: isDark 
            ? identity.gradients.dark.card 
            : identity.gradients.light.card
        }}
      >
        <div className="flex items-center gap-4">
          <div 
            className={cn("h-16 w-16 rounded-xl", animate && "animate-pulse")}
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          />
          <div className="flex-1 space-y-3">
            <div 
              className={cn("h-6 w-48 rounded", animate && "animate-pulse")}
              style={{ backgroundColor: 'rgba(255,255,255,0.3)' }}
            />
            <div 
              className={cn("h-4 w-64 rounded", animate && "animate-pulse")}
              style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'stat') {
    return (
      <div className={cn("space-y-2", className)}>
        <div 
          className={cn("h-4 w-20 rounded", animate && "animate-pulse")}
          style={{ backgroundColor: `${colors.primary}20` }}
        />
        <div 
          className={cn("h-8 w-32 rounded", animate && "animate-pulse")}
          style={{ backgroundColor: `${colors.primary}25` }}
        />
        <div 
          className={cn("h-3 w-24 rounded", animate && "animate-pulse")}
          style={{ backgroundColor: `${colors.accent}15` }}
        />
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div 
        className={cn("rounded-lg border p-4 space-y-3", className)}
        style={{
          background: `linear-gradient(to bottom, ${colors.primary}05, ${colors.accent}05)`,
          borderColor: `${colors.primary}20`
        }}
      >
        <div className="flex items-end justify-between gap-2 h-32">
          {[60, 80, 45, 90, 70, 55].map((height, i) => (
            <div
              key={i}
              className={cn("flex-1 rounded-t", animate && "animate-pulse")}
              style={{ 
                height: `${height}%`,
                backgroundColor: `${colors.primary}30`,
                animationDelay: `${i * 100}ms`
              }}
            />
          ))}
        </div>
        <div className="flex justify-between">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={cn("h-2 w-8 rounded", animate && "animate-pulse")}
              style={{ backgroundColor: `${colors.accent}20` }}
            />
          ))}
        </div>
      </div>
    );
  }

  // Default: text variant
  return (
    <div 
      className={baseClasses}
      style={{ backgroundColor: `${colors.primary}15` }}
    />
  );
}
