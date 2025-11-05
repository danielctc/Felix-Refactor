import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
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

export type ProgressStage = "validating" | "processing" | "saving" | "complete" | "error";

interface ReportProgressModalProps {
  open: boolean;
  stage: ProgressStage;
  error?: string;
  onCancel?: () => void;
}

const STAGE_CONFIG = {
  validating: {
    label: "Validating",
    description: "Checking your report configuration...",
    progress: 25,
  },
  processing: {
    label: "Processing",
    description: "Generating your report...",
    progress: 50,
  },
  saving: {
    label: "Saving",
    description: "Finalizing and saving your report...",
    progress: 75,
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

export function ReportProgressModal({ open, stage, error, onCancel }: ReportProgressModalProps) {
  const config = STAGE_CONFIG[stage];
  const isComplete = stage === "complete";
  const isError = stage === "error";
  const isProcessing = stage === "validating" || stage === "processing" || stage === "saving";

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
                <strong>Please do not close this page.</strong> Report generation may take up to 5 minutes as we pull in large amounts of data.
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
            <p className="text-sm text-destructive">
              Please try again or contact support if the problem persists.
            </p>
          )}

          {isProcessing && onCancel && (
            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
