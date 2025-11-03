import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface DashboardPageProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  headerContent?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DashboardPage({
  title,
  description,
  actions,
  headerContent,
  children,
  className,
}: DashboardPageProps) {
  const descriptionContent =
    typeof description === "string" ? (
      <p className="text-muted-foreground">{description}</p>
    ) : (
      description
    );

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{title}</h1>
          {descriptionContent}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {headerContent}
      {children}
    </div>
  );
}
