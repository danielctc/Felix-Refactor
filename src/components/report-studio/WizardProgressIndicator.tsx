import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";

interface Step {
  title: string;
  description?: string;
}

interface WizardProgressIndicatorProps {
  steps: Step[];
  currentStep: number;
  reportType?: string;
  className?: string;
}

export function WizardProgressIndicator({
  steps,
  currentStep,
  reportType = "technology",
  className,
}: WizardProgressIndicatorProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const identity = getReportTypeIdentity(reportType);
  const colors = isDark ? identity.colors.dark : identity.colors.light;

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isUpcoming = index > currentStep;

          return (
            <div key={index} className="flex-1 flex items-center">
              {/* Step Circle */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300",
                    isCompleted && "shadow-md",
                    isCurrent && "shadow-lg ring-4 ring-offset-2"
                  )}
                  style={{
                    backgroundColor: isCompleted || isCurrent
                      ? `hsl(${colors.primary})`
                      : "hsl(var(--muted))",
                    color: isCompleted || isCurrent ? "white" : "hsl(var(--muted-foreground))",
                    ...(isCurrent && { boxShadow: `0 0 0 4px hsl(${colors.primary} / 0.2)` }),
                  }}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>

                {/* Step Label */}
                <div className="mt-2 text-center max-w-[120px]">
                  <p
                    className={cn(
                      "text-sm font-medium transition-colors",
                      isCurrent && "font-semibold"
                    )}
                    style={{
                      color: isCurrent || isCompleted
                        ? `hsl(${colors.primary})`
                        : "hsl(var(--muted-foreground))",
                    }}
                  >
                    {step.title}
                  </p>
                  {step.description && isCurrent && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {step.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Connecting Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 h-0.5 mx-4 relative top-[-20px]">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      background: isCompleted
                        ? `hsl(${colors.primary})`
                        : "hsl(var(--border))",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Progress Bar */}
      <div className="mt-8 w-full h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full transition-all duration-500 ease-out rounded-full"
          style={{
            width: `${((currentStep) / (steps.length - 1)) * 100}%`,
            background: `linear-gradient(90deg, hsl(${colors.primary}), hsl(${colors.accent}))`,
          }}
        />
      </div>

      {/* Completion Percentage */}
      <div className="mt-2 text-right">
        <span
          className="text-sm font-semibold"
          style={{ color: `hsl(${colors.primary})` }}
        >
          {Math.round((currentStep / (steps.length - 1)) * 100)}% Complete
        </span>
      </div>
    </div>
  );
}
