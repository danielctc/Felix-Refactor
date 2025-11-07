import { CheckCircle2, Loader2, AlertCircle, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export type ProgressStage = "validating" | "processing" | "part1" | "part2" | "part3" | "combining" | "saving" | "complete" | "error";

interface ReportProgressModalProps {
  open: boolean;
  stage: ProgressStage;
  error?: string;
  requestId?: string;
  debugPayload?: unknown;
  isAdmin?: boolean;
  onCancel?: () => void;
}

const STAGE_CONFIG = {
  validating: {
    label: "Validating",
    description: "Checking your report configuration...",
    progress: 10,
  },
  processing: {
    label: "Processing",
    description: "Generating your report...",
    progress: 20,
  },
  part1: {
    label: "Part 1 of 3",
    description: "Generating core analysis and overview...",
    progress: 35,
  },
  part2: {
    label: "Part 2 of 3",
    description: "Building implementation strategy...",
    progress: 55,
  },
  part3: {
    label: "Part 3 of 3",
    description: "Creating supporting sections...",
    progress: 75,
  },
  combining: {
    label: "Combining",
    description: "Merging all sections into final report...",
    progress: 85,
  },
  saving: {
    label: "Saving",
    description: "Finalizing and saving your report...",
    progress: 95,
  },
  complete: {
    label: "Complete",
    description: "Your report has been created successfully!",
    progress: 100,
  },
  error: {
    label: "Error",
    description: "Something went wrong",
    progress: 0,
  },
};

export function ReportProgressModal({ 
  open, 
  stage, 
  error, 
  requestId, 
  debugPayload, 
  isAdmin = false,
  onCancel 
}: ReportProgressModalProps) {
  const config = STAGE_CONFIG[stage];
  const isComplete = stage === "complete";
  const isError = stage === "error";
  const isProcessing = stage === "validating" || stage === "processing" || stage === "part1" || stage === "part2" || stage === "part3" || stage === "combining" || stage === "saving";
  const [showDebug, setShowDebug] = useState(false);
  const { toast } = useToast();

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" hideCloseButton>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isComplete ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                Report Generated
              </>
            ) : isError ? (
              <>
                <span className="text-destructive">Generation Failed</span>
              </>
            ) : (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating Report
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isError && error ? error : config.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {isProcessing && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="ml-2">
                <strong>Please do not close this page.</strong> Report generation may take 10-15 minutes for Maximum Detail reports with real-time intelligence gathering (Perplexity, Tavily, Firecrawl). Standard reports complete in 3-5 minutes.
              </AlertDescription>
            </Alert>
          )}
          <Progress value={config.progress} className="h-2" />
          
          <div className="space-y-2">
            {Object.entries(STAGE_CONFIG).map(([key, stageConfig]) => {
              if (key === "error") return null;
              
              const isCurrent = stage === key;
              const isPast = config.progress > stageConfig.progress;
              const isFuture = config.progress < stageConfig.progress;

              return (
                <div
                  key={key}
                  className={`flex items-center gap-3 text-sm ${
                    isCurrent
                      ? "text-foreground font-medium"
                      : isPast
                      ? "text-muted-foreground"
                      : "text-muted-foreground/50"
                  }`}
                >
                  {isPast ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border-2 border-muted flex-shrink-0" />
                  )}
                  <span>{stageConfig.label}</span>
                </div>
              );
            })}
          </div>

          {isError && (
            <>
              <p className="text-sm text-destructive">
                Please try again or contact support if the problem persists.
              </p>
              
              {requestId && (
                <div className="mt-3 p-3 bg-muted rounded-md">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-mono text-muted-foreground">
                      Request ID: {requestId}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(requestId);
                        toast({ title: "Copied", description: "Request ID copied to clipboard" });
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}

              {isAdmin && debugPayload && (
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowDebug(!showDebug)}
                    className="w-full"
                  >
                    {showDebug ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                    Debug Info
                  </Button>
                  
                  {showDebug && (
                    <div className="mt-2 p-3 bg-muted rounded-md max-h-60 overflow-auto">
                      <pre className="text-xs font-mono whitespace-pre-wrap">
                        {JSON.stringify(debugPayload, null, 2)}
                      </pre>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard.writeText(JSON.stringify({ requestId, payload: debugPayload, error }, null, 2));
                          toast({ title: "Copied", description: "Debug info copied to clipboard" });
                        }}
                        className="mt-2 w-full"
                      >
                        <Copy className="h-3 w-3 mr-2" />
                        Copy All Debug Info
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {(isProcessing || isError || isComplete) && onCancel && (
            <div className="flex justify-end pt-2">
              <Button 
                variant={isError ? "default" : "outline"} 
                onClick={onCancel}
              >
                {isError ? "Close" : isComplete ? "Done" : "Cancel"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
