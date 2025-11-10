import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface ReportTypeHeaderProps {
  reportType: string;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function ReportTypeHeader({
  reportType,
  title,
  subtitle,
  className,
}: ReportTypeHeaderProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const identity = getReportTypeIdentity(reportType);
  const Icon = identity.icon;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg p-8",
        className
      )}
      style={{
        background: isDark
          ? identity.gradients.dark.card
          : identity.gradients.light.card,
      }}
    >
      {/* Pattern overlay */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.1),transparent)]" />
      </div>

      <div className="relative z-10 flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
          <Icon className="w-8 h-8 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-white">
            {title || identity.name}
          </h2>
          {subtitle && (
            <p className="text-white/90 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}
