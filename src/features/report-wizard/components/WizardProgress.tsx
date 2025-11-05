import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface WizardProgressProps {
  steps: Array<{ number: number; title: string; description?: string }>;
  currentStep: number;
  onStepClick?: (step: number) => void;
  reportType: string | null;
}

export function WizardProgress({ steps, currentStep, onStepClick, reportType }: WizardProgressProps) {
  const canNavigateToStep = (stepNumber: number) => {
    // Can always go back to previous steps
    // Can't skip ahead to future steps
    return stepNumber < currentStep || stepNumber === currentStep;
  };

  return (
    <nav aria-label="Progress">
      <ol className="flex items-center justify-between w-full">
        {steps.map((step, idx) => {
          const isCompleted = step.number < currentStep;
          const isCurrent = step.number === currentStep;
          const canNavigate = canNavigateToStep(step.number) && onStepClick && reportType;

          return (
            <li key={step.number} className={cn("flex-1 relative", idx !== steps.length - 1 && "pr-8")}>
              {/* Connector line */}
              {idx !== steps.length - 1 && (
                <div className="absolute top-5 left-1/2 w-full h-0.5 -ml-4">
                  <div
                    className={cn(
                      "h-full transition-colors",
                      isCompleted ? "bg-primary" : "bg-border"
                    )}
                  />
                </div>
              )}

              {/* Step button */}
              <Button
                variant="ghost"
                className={cn(
                  "relative flex flex-col items-center w-full p-2 group",
                  !canNavigate && "cursor-default"
                )}
                onClick={() => canNavigate && onStepClick(step.number)}
                disabled={!canNavigate}
              >
                <div
                  className={cn(
                    "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors z-10",
                    isCompleted && "bg-primary border-primary text-primary-foreground",
                    isCurrent && "border-primary bg-background text-primary",
                    !isCompleted && !isCurrent && "border-border bg-background text-muted-foreground",
                    canNavigate && "group-hover:border-primary group-hover:bg-primary/10"
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <span className="text-sm font-semibold">{step.number}</span>
                  )}
                </div>
                <div className="mt-2 text-center">
                  <p
                    className={cn(
                      "text-sm font-medium transition-colors",
                      isCurrent && "text-primary",
                      !isCurrent && "text-muted-foreground",
                      canNavigate && "group-hover:text-primary"
                    )}
                  >
                    {step.title}
                  </p>
                  {step.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">
                      {step.description}
                    </p>
                  )}
                </div>
              </Button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}