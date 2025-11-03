import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { publishDesign } from "@/lib/thesys";
import { useToast } from "@/hooks/use-toast";

export interface BuildReportOptions {
  title: string;
  subject: string;
  reportType?: string;
  context?: Record<string, unknown>[];
  systemPrompt?: string;
}

export function useReportBuilder() {
  const [isBuilding, setIsBuilding] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const { toast } = useToast();

  const buildReport = async (options: BuildReportOptions) => {
    setIsBuilding(true);
    setReportData(null);

    try {
      // Generate slug from title
      const slug = options.title.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();

      // Call Thesys API to generate report
      const result = await publishDesign({
        slug,
        subject: options.subject,
        reportType: options.reportType,
        context: options.context,
        systemPromptOverride: options.systemPrompt,
      });

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      // Save to database
      const { data: report, error } = await supabase
        .from("report")
        .insert([{
          slug,
          title: options.title,
          content: result.c1_response as any,
          user_id: user?.id,
        }])
        .select()
        .single();

      if (error) throw error;

      setReportData(report);
      toast({
        title: "Report generated",
        description: "Your report has been created successfully",
      });

      return report;
    } catch (error) {
      console.error("Error building report:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate report",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsBuilding(false);
    }
  };

  return {
    buildReport,
    isBuilding,
    reportData,
  };
}
