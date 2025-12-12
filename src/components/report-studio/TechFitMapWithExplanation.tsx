import { TechFitMap } from "./TechFitMap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface TechFitMapWithExplanationProps {
  data: Array<{
    vendor: string;
    x: number;
    y: number;
  }>;
  xLabel?: string;
  yLabel?: string;
  title?: string;
  showExplanation?: boolean;
}

export function TechFitMapWithExplanation({
  data,
  xLabel,
  yLabel,
  title,
  showExplanation = true,
}: TechFitMapWithExplanationProps) {
  return (
    <div className="space-y-4">
      {showExplanation && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-2">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <CardTitle className="text-base">About TechFit Map</CardTitle>
                <CardDescription className="mt-2">
                  The TechFitMap positions vendors on two axes: <strong>customer proof</strong> (evidence of successful deployments, case studies, and testimonials) and <strong>execution strength</strong> (delivery track record, support quality, and product stability).
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">What it shows:</strong> Where vendors sit in terms of proven customer success versus their operational excellence.</p>
              <p><strong className="text-foreground">How to read it:</strong> Vendors in the top-right quadrant demonstrate both strong customer evidence and excellent execution. Those in other quadrants may excel in one dimension but need improvement in another.</p>
            </div>
          </CardContent>
        </Card>
      )}
      <TechFitMap data={data} xLabel={xLabel} yLabel={yLabel} title={title} />
    </div>
  );
}
