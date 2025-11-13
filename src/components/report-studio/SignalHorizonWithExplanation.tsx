import { SignalHorizon } from "./SignalHorizon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface SignalHorizonWithExplanationProps {
  data: Array<{
    name: string;
    socialMomentum: number;
    llmCuriosity: number;
    confidence: number;
  }>;
  showExplanation?: boolean;
}

export function SignalHorizonWithExplanation({
  data,
  showExplanation = true,
}: SignalHorizonWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About Signal Horizon</CardTitle>
                <CardDescription className="mt-2">
                  The Signal Horizon maps emerging themes by social momentum (community discussion and trend direction) and AI curiosity (how often people seek AI assistance about it).
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2">
              <p><strong>What it shows:</strong> Emerging signals scored on social momentum (0-100, based on discussion levels, news coverage, social media activity) and AI curiosity (0-100, how often people ask AI assistants for help, tutorials, or comparisons).</p>
              <p><strong>How to read it:</strong> Top-right signals have both strong social buzz and high AI query volume—indicating mainstream breakthrough potential. Top-left shows social momentum without AI interest (possibly overhyped). Bottom-right suggests emerging technical interest not yet mainstream. Bottom-left indicates early-stage or declining themes.</p>
              <p><strong>Data source:</strong> AI analysis of discussion trends, media coverage, social media activity, search patterns, and AI assistant query frequency for each theme.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <SignalHorizon data={data} />
    </div>
  );
}
