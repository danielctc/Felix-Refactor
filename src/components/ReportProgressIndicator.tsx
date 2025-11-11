import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReportPreviewSkeleton } from "./ReportPreviewSkeleton";

interface ReportProgressIndicatorProps {
  startTime?: string;
  reportType?: string;
}

const STAGES = [
  { name: "Initialising", duration: 15, description: "Setting up report framework" },
  { name: "Analysing data", duration: 30, description: "Processing information" },
  { name: "Generating insights", duration: 40, description: "Creating analysis" },
  { name: "Building visualisations", duration: 25, description: "Crafting charts and graphs" },
  { name: "Finalising", duration: 10, description: "Completing report" },
];

const TOTAL_DURATION = STAGES.reduce((sum, stage) => sum + stage.duration, 0); // 120 seconds = 2 minutes

export function ReportProgressIndicator({ startTime, reportType }: ReportProgressIndicatorProps) {
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = startTime ? new Date(startTime).getTime() : Date.now();
    
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - start) / 1000);
      setElapsed(elapsedSeconds);

      // Calculate progress (max 95% until actually complete)
      const rawProgress = Math.min((elapsedSeconds / TOTAL_DURATION) * 100, 95);
      setProgress(rawProgress);

      // Determine current stage
      let cumulativeDuration = 0;
      let stageIndex = 0;
      
      for (let i = 0; i < STAGES.length; i++) {
        cumulativeDuration += STAGES[i].duration;
        if (elapsedSeconds < cumulativeDuration) {
          stageIndex = i;
          break;
        }
        stageIndex = STAGES.length - 1;
      }
      
      setCurrentStage(stageIndex);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const estimatedRemaining = Math.max(0, TOTAL_DURATION - elapsed);
  const minutes = Math.floor(estimatedRemaining / 60);
  const seconds = estimatedRemaining % 60;

  return (
    <div className="space-y-6">
      {/* Progress Card */}
      <Card className="border-blue-500/50 bg-blue-50/50 dark:bg-blue-500/5 sticky top-4 z-10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="text-blue-900 dark:text-blue-100">
              Building your {reportType || ''} report
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-blue-800 dark:text-blue-200">
                {STAGES[currentStage].name}
              </span>
              <span className="text-blue-600 dark:text-blue-400">
                {estimatedRemaining > 0 ? (
                  <>
                    {minutes > 0 && `${minutes}m `}
                    {seconds}s remaining
                  </>
                ) : (
                  "Almost done..."
                )}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-blue-700 dark:text-blue-300">
              {STAGES[currentStage].description}
            </p>
          </div>

          <div className="space-y-1.5">
            {STAGES.map((stage, index) => (
              <div
                key={stage.name}
                className={`flex items-center gap-2 text-xs transition-opacity ${
                  index < currentStage
                    ? "opacity-50"
                    : index === currentStage
                    ? "opacity-100 font-medium"
                    : "opacity-30"
                }`}
              >
                <div
                  className={`h-1.5 w-1.5 rounded-full ${
                    index < currentStage
                      ? "bg-green-500"
                      : index === currentStage
                      ? "bg-blue-500 animate-pulse"
                      : "bg-gray-300 dark:bg-gray-600"
                  }`}
                />
                <span className="text-blue-900 dark:text-blue-100">{stage.name}</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-blue-600 dark:text-blue-400 pt-2 border-t border-blue-200 dark:border-blue-800">
            This page will automatically refresh when your report is ready
          </p>
        </CardContent>
      </Card>

      {/* Report Preview Skeleton */}
      <ReportPreviewSkeleton reportType={reportType} />
    </div>
  );
}
