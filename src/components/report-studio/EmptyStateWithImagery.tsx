import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateWithImageryProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  pattern?: "dots" | "grid" | "waves";
}

export function EmptyStateWithImagery({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
  pattern = "dots",
}: EmptyStateWithImageryProps) {
  const patternStyles = {
    dots: "bg-[radial-gradient(circle_at_1px_1px,hsl(var(--muted-foreground)/0.15)_1px,transparent_0)] [background-size:24px_24px]",
    grid: "bg-[linear-gradient(hsl(var(--border))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border))_1px,transparent_1px)] [background-size:32px_32px]",
    waves: "bg-[radial-gradient(ellipse_at_top,hsl(var(--muted))_0%,transparent_50%)]",
  };

  return (
    <div
      className={cn(
        "relative rounded-lg border-2 border-dashed border-muted-foreground/25 p-12 text-center overflow-hidden",
        className
      )}
    >
      {/* Pattern background */}
      <div className={cn("absolute inset-0 opacity-30", patternStyles[pattern])} />

      {/* Content */}
      <div className="relative z-10 max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-muted mx-auto flex items-center justify-center">
          <Icon className="w-8 h-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold">{title}</h3>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {actionLabel && onAction && (
          <Button onClick={onAction} size="lg">
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
