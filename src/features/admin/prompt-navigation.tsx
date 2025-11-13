import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * PROMPT NAVIGATION HELPER
 * Shows users how to find and navigate between different prompt management areas
 */
export function PromptNavigationHelper() {
  return (
    <Alert className="mb-6">
      <Info className="h-4 w-4" />
      <AlertTitle>Finding Your Prompts</AlertTitle>
      <AlertDescription>
        <ul className="list-disc pl-5 space-y-1 mt-2">
          <li>
            <strong>Master Prompts:</strong>{" "}
            <Link to="/admin/prompts" className="text-primary hover:underline">
              View all system/user prompts
            </Link>{" "}
            - manage AI instructions and templates
          </li>
          <li>
            <strong>Queue Analytics:</strong>{" "}
            <Link to="/admin/queue-analytics" className="text-primary hover:underline">
              Monitor report generation queue
            </Link>{" "}
            - track queue performance and capacity
          </li>
          <li>
            <strong>Control Frames:</strong>{" "}
            <Link to="/admin/control-frames" className="text-primary hover:underline">
              View structural templates
            </Link>{" "}
            - define report layouts and component requirements
          </li>
          <li>
            <strong>Agile Prompts:</strong> Filter by practice_area = "agile" to see sprint planning prompts
          </li>
        </ul>
      </AlertDescription>
    </Alert>
  );
}
