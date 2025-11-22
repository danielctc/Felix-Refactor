import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BarChart3, Loader2 } from "lucide-react";
import { useState } from "react";

interface ProcessReportChartsButtonProps {
  reportId: string;
  onSuccess?: () => void;
}

export function ProcessReportChartsButton({ reportId, onSuccess }: ProcessReportChartsButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleProcess = async () => {
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("process-report-charts", {
        body: { reportId }
      });

      if (error) throw error;

      toast.success(data.message || "Charts processed successfully");
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to process charts");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Button
      onClick={handleProcess}
      disabled={isProcessing}
      size="sm"
      variant="outline"
      className="border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
    >
      {isProcessing ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <BarChart3 className="h-4 w-4" />
      )}
      <span className="ml-2">Process Charts</span>
    </Button>
  );
}
