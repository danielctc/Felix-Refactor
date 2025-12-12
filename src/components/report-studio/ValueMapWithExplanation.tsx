import { ValueMap } from "./ValueMap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface ValueMapWithExplanationProps {
  data: Array<{
    name: string;
    ease?: number;
    impact?: number;
    traction?: number;
    x?: number;
    y?: number;
    value?: number;
  }>;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  description?: string;
  showExplanation?: boolean;
}

export function ValueMapWithExplanation({
  data,
  title,
  xLabel,
  yLabel,
  description,
  showExplanation = true,
}: ValueMapWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5 rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Value Map</CardTitle>
                <CardDescription className="mt-2">
                  The Value Map compares strategic options across key dimensions, positioning each option based on its relative strengths.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> Each option is positioned based on two key metrics. Bubble size represents relative weight or importance.</p>
              <p><strong>How to read it:</strong> Options in the top-right quadrant typically represent the strongest performers across both dimensions. Consider both position and bubble size when evaluating options.</p>
              <p><strong>Data source:</strong> AI assessment based on analysis of publicly available information, market data, and industry benchmarks.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <ValueMap 
        data={data} 
        title={title}
        xLabel={xLabel}
        yLabel={yLabel}
        description={description}
      />
    </div>
  );
}
