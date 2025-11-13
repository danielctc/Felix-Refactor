import { SignalCurve } from "./SignalCurve";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface SignalCurveWithExplanationProps {
  data: Array<{
    t: number;
    stage: string;
    value: number;
  }>;
  theme: string;
  showExplanation?: boolean;
}

export function SignalCurveWithExplanation({
  data,
  theme,
  showExplanation = true,
}: SignalCurveWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Signal Curve</CardTitle>
                <CardDescription className="mt-2">
                  The Signal Curve tracks how expectations and attention for a technology theme evolve over time, from early experimentation through peak excitement to mature adoption.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> The journey of a technology theme through different stages—from initial experiments, through rapid growth and peak hype, often followed by a "reality check," and eventually reaching stable, productive use.</p>
              <p><strong>How to read it:</strong> The curve helps identify where a technology sits in its maturity cycle. Early stages show low but rising expectations, peaks indicate maximum hype, and valleys represent periods of disillusionment before practical value emerges.</p>
              <p><strong>Data source:</strong> AI analysis of historical trends, media coverage, industry adoption patterns, and market sentiment over the specified time period.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <SignalCurve data={data} theme={theme} />
    </div>
  );
}
