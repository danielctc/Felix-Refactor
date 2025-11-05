import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SmartGridProps {
  children: ReactNode;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
  variant?: "default" | "compact" | "spacious";
}

/**
 * Intelligent grid layout that adapts based on content and screen size
 */
export function SmartGrid({ 
  children, 
  columns = 2, 
  className,
  variant = "default" 
}: SmartGridProps) {
  const columnClasses = {
    1: "grid-cols-1",
    2: "grid-cols-1 lg:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  };

  const gapClasses = {
    default: "gap-6",
    compact: "gap-4",
    spacious: "gap-8",
  };

  return (
    <div 
      className={cn(
        "grid",
        columnClasses[columns],
        gapClasses[variant],
        "w-full",
        className
      )}
    >
      {children}
    </div>
  );
}
