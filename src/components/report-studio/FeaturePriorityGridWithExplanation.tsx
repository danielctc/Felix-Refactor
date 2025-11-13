import { FeaturePriorityGrid } from "./FeaturePriorityGrid";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface FeaturePriorityGridWithExplanationProps {
  data: Array<{
    feature: string;
    importance: number;
    delight: number;
  }>;
  showExplanation?: boolean;
}

export function FeaturePriorityGridWithExplanation({
  data,
  showExplanation = true,
}: FeaturePriorityGridWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Feature Priority Grid</CardTitle>
                <CardDescription className="mt-2">
                  The Feature Priority Grid scores product features on two axes: importance (how much users need it) and delight (how much positive surprise or enjoyment it adds).
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> Features plotted by importance (0-100, must-have vs nice-to-have) and delight (0-100, functional baseline vs wow factor).</p>
              <p><strong>How to read it:</strong> Top-left region (high importance, low delight) = table stakes features users expect. Top-right (high importance, high delight) = differentiators that satisfy core needs while creating excitement. Bottom-right (low importance, high delight) = potential delighters for niche users. Bottom-left = lowest priority.</p>
              <p><strong>Data source:</strong> AI evaluation based on user needs analysis, market research, and comparative product feature studies.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <FeaturePriorityGrid data={data.map(f => ({ feature: f.feature, importance: f.importance, delight: f.delight }))} />
    </div>
  );
}
