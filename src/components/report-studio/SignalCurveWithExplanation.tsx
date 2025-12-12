import { SignalCurve } from "./SignalCurve";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface SignalCurveWithExplanationProps {
  data: Array<{
    t?: number;
    stage?: string;
    value?: number;
    x?: number;
    y?: number;
    label?: string;
    name?: string;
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
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl">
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
            <div className="text-sm space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">What it shows:</strong> The journey of a technology theme through different stages—from initial experiments, through rapid growth and peak hype, often followed by a "reality check," and eventually reaching stable, productive use.</p>
              <p><strong className="text-foreground">How to read it:</strong> The curve helps identify where a technology sits in its maturity cycle. Early stages show low but rising expectations, peaks indicate maximum hype, and valleys represent periods of disillusionment before practical value emerges.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <SignalCurve data={data} theme={theme} />
    </div>
  );
}
