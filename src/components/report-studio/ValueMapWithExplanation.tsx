import { ValueMap } from "./ValueMap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface ValueMapWithExplanationProps {
  data: Array<{
    name: string;
    ease: number;
    impact: number;
    traction: number;
  }>;
  showExplanation?: boolean;
}

export function ValueMapWithExplanation({
  data,
  showExplanation = true,
}: ValueMapWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Value Map</CardTitle>
                <CardDescription className="mt-2">
                  The Value Map compares strategic options across three dimensions: ease of implementation, business impact, and real-world traction.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> Each option is scored on ease (0-100, how simple to implement), impact (0-100, potential business value), and traction (0-100, existing market adoption or momentum). Bubble size represents traction.</p>
              <p><strong>How to read it:</strong> Options in the top-right with large bubbles are "quick wins"—easy to implement with high impact and strong market traction. Top-left options have high impact but may be harder to execute. Bottom areas suggest lower-priority initiatives.</p>
              <p><strong>Data source:</strong> AI assessment based on implementation complexity, business case analysis, and current market adoption patterns for similar initiatives.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <ValueMap data={data} />
    </div>
  );
}
