import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";

interface QuickGenerateOptions {
  subject: string;
  reportType: string;
  prompt?: string;
}

export function useQuickGenerate() {
  const navigate = useNavigate();
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");

  const generateSlug = (subject: string, reportType: string): string => {
    const cleanSubject = subject
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 30);
    const timestamp = Date.now().toString(36);
    return `${reportType}-${cleanSubject}-${timestamp}`;
  };

  const quickGenerate = async (options: QuickGenerateOptions) => {
    const { subject, reportType, prompt } = options;
    
    if (!subject.trim()) {
      toast({
        title: "Subject required",
        description: "Please enter a subject for your report.",
        variant: "destructive"
      });
      return null;
    }

    setIsGenerating(true);
    setProgress(5);
    setStage("Starting generation...");

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to generate reports.",
          variant: "destructive"
        });
        setIsGenerating(false);
        return null;
      }

      const slug = generateSlug(subject, reportType);
      
      setProgress(10);
      setStage("Initiating AI research...");

      // Build the prompt
      const fullPrompt = prompt || `
Create a comprehensive ${reportType} report about: ${subject}

Focus on:
- Current market landscape and trends
- Key players and their positions
- Technical capabilities and limitations
- Strategic recommendations
- Future outlook and predictions

Provide specific data points, statistics, and actionable insights.
      `.trim();

      // Call the edge function
      const { data, error } = await supabase.functions.invoke('deep-research-report', {
        body: {
          slug,
          prompt: fullPrompt,
          subject,
          reportType,
          userId: user.id,
          quickGenerate: true
        }
      });

      if (error) {
        console.error('[useQuickGenerate] Edge function error:', error);
        throw new Error(error.message || 'Failed to generate report');
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Report generation failed');
      }

      setProgress(100);
      setStage("Report ready!");

      toast({
        title: "Report Generated!",
        description: `Your ${reportType} report is ready to view.`
      });

      // Navigate to the report (use /reports/ route for report table)
      navigate(`/reports/${slug}`);

      return { slug, reportId: data.reportId };

    } catch (error) {
      console.error('[useQuickGenerate] Error:', error);
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "An error occurred during generation.",
        variant: "destructive"
      });
      return null;
    } finally {
      setIsGenerating(false);
      setProgress(0);
      setStage("");
    }
  };

  return {
    quickGenerate,
    isGenerating,
    progress,
    stage
  };
}
