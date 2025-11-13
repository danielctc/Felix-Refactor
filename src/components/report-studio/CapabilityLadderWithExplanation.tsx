import { CapabilityLadder } from "./CapabilityLadder";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface CapabilityLadderWithExplanationProps {
  data: Array<{
    level: string;
    score: number;
  }>;
  title: string;
  showExplanation?: boolean;
}

export function CapabilityLadderWithExplanation({
  data,
  title,
  showExplanation = true,
}: CapabilityLadderWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Capability Ladder</CardTitle>
                <CardDescription className="mt-2">
                  The Capability Ladder assesses organisational or market maturity across five progressive levels: Ad-hoc, Repeatable, Structured, Measured, and Optimised.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> Where capabilities or practices sit on a maturity scale from 1 (Ad-hoc, inconsistent execution) to 5 (Optimised, continuous improvement with data-driven refinement).</p>
              <p><strong>How to read it:</strong> Lower scores (1-2) indicate immature, inconsistent practices. Middle scores (3) suggest defined processes. Higher scores (4-5) demonstrate measurement-driven optimisation. Each level description explains what that stage looks like in practice.</p>
              <p><strong>Data source:</strong> AI analysis comparing observed practices against established maturity models, industry benchmarks, and best practice frameworks.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <CapabilityLadder data={data} title={title} />
    </div>
  );
}
