import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ComparisonFeature {
  feature: string;
  values: Record<string, string | boolean | number>;
  category?: string;
}

interface ComparisonGridProps {
  title?: string;
  entities: string[];
  features: ComparisonFeature[];
  highlightBest?: boolean;
}

const renderValue = (value: string | boolean | number) => {
  if (typeof value === "boolean") {
    return value ? (
      <Check className="h-5 w-5 text-green-500 mx-auto" />
    ) : (
      <X className="h-5 w-5 text-red-500 mx-auto" />
    );
  }
  
  if (value === "N/A" || value === "n/a" || value === "-") {
    return <Minus className="h-4 w-4 text-muted-foreground mx-auto" />;
  }

  return <span className="text-sm">{value}</span>;
};

const groupByCategory = (features: ComparisonFeature[]) => {
  const grouped: Record<string, ComparisonFeature[]> = {};
  
  features.forEach(feature => {
    const category = feature.category || "General";
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(feature);
  });
  
  return grouped;
};

export const ComparisonGrid = ({ 
  title = "Feature Comparison", 
  entities, 
  features,
  highlightBest = false 
}: ComparisonGridProps) => {
  if (!entities || entities.length === 0 || !features || features.length === 0) {
    return null;
  }

  const groupedFeatures = groupByCategory(features);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">{title}</h3>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-3 text-left font-semibold text-sm sticky left-0 bg-muted/50 z-10">
                  Feature
                </th>
                {entities.map((entity, idx) => (
                  <th
                    key={idx}
                    className={cn(
                      "p-3 text-center font-semibold text-sm min-w-[150px]",
                      idx === 0 && highlightBest && "bg-primary/10"
                    )}
                  >
                    <div className="flex flex-col items-center gap-1">
                      {entity}
                      {idx === 0 && highlightBest && (
                        <Badge variant="default" className="text-xs">
                          Recommended
                        </Badge>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(groupedFeatures).map(([category, categoryFeatures]) => (
                <>
                  <tr key={category} className="bg-muted/30">
                    <td
                      colSpan={entities.length + 1}
                      className="p-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {category}
                    </td>
                  </tr>
                  {categoryFeatures.map((feature, featureIdx) => (
                    <tr
                      key={`${category}-${featureIdx}`}
                      className="border-b last:border-0 hover:bg-muted/20"
                    >
                      <td className="p-3 text-sm font-medium sticky left-0 bg-background">
                        {feature.feature}
                      </td>
                      {entities.map((entity, entityIdx) => (
                        <td
                          key={entityIdx}
                          className={cn(
                            "p-3 text-center",
                            entityIdx === 0 && highlightBest && "bg-primary/5"
                          )}
                        >
                          {renderValue(feature.values[entity])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
