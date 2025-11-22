import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LucideIcon } from "lucide-react";

interface StatItem {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
}

interface QuickStatsCardProps {
  title: string;
  stats: StatItem[];
}

export function QuickStatsCard({ title, stats }: QuickStatsCardProps) {
  const glassmorphism = useMemo(() => {
    const variants = ['blue-teal', 'purple-pink', 'gold-orange'] as const;
    return variants[Math.floor(Math.random() * variants.length)];
  }, []);

  return (
    <Card glassmorphism={glassmorphism}>
      <CardHeader className="space-y-2">
        <Badge variant="outline-hero" className="w-fit">
          {title}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {Icon && <Icon className="w-4 h-4 text-warning" />}
                <span className="text-sm text-muted-foreground">{stat.label}</span>
              </div>
              <span className="text-lg font-semibold">{stat.value}</span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
