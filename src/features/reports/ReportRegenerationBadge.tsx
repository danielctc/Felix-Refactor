import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface ReportRegenerationBadgeProps {
  generationCount: number;
  originalSlug?: string | null;
}

export function ReportRegenerationBadge({ 
  generationCount, 
  originalSlug 
}: ReportRegenerationBadgeProps) {
  // Don't show badge for first generation
  if (!generationCount || generationCount === 1) {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="secondary" className="gap-1 text-xs">
            <RefreshCw className="h-3 w-3" />
            v{generationCount}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">
            This is regeneration #{generationCount}
            {originalSlug && ` of ${originalSlug}`}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
