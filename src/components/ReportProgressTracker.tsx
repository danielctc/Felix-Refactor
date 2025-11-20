import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, AlertCircle, Brain, Sparkles, FileCheck, Clock, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ReportProgress {
  slug: string;
  stage: 'initializing' | 'research' | 'generation' | 'validation' | 'complete';
  progress: number;
  current_section?: string;
  sections_complete: number;
  sections_total: number;
  charts_generated: number;
  charts_target: number;
  estimated_time_remaining: number;
  tool_calls_completed: number;
  tool_calls_total: number;
  updated_at: string;
}

interface ReportProgressTrackerProps {
  reportSlug: string;
  onComplete?: () => void;
  onCancel?: () => void;
  queuePosition?: number | null;
  estimatedMinutes?: number | null;
}

const stageIcons = {
  initializing: Loader2,
  research: Brain,
  generation: Sparkles,
  validation: FileCheck,
  complete: CheckCircle2,
};

const stageLabels = {
  initializing: 'Initializing Report',
  research: 'Gathering Intelligence',
  generation: 'Generating Content',
  validation: 'Validating Structure',
  complete: 'Complete',
};

const stageDescriptions = {
  initializing: 'Setting up report structure and parameters',
  research: 'Calling external APIs for real-time data',
  generation: 'AI is crafting your comprehensive report',
  validation: 'Ensuring report meets quality standards',
  complete: 'Your report is ready to view',
};

export function ReportProgressTracker({ 
  reportSlug, 
  onComplete, 
  onCancel,
  queuePosition, 
  estimatedMinutes 
}: ReportProgressTrackerProps) {
  const [progress, setProgress] = useState<ReportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleCancelReport = async () => {

    setIsCancelling(true);
    try {
      const { error: updateError } = await supabase
        .from('dashboard')
        .update({
          processing_status: 'failed',
          processing_error: 'Cancelled by user',
          updated_at: new Date().toISOString()
        })
        .eq('slug', reportSlug);

      if (updateError) {
        throw updateError;
      }

      toast({
        title: "Report Cancelled",
        description: "You can create a new report anytime"
      });

      if (onCancel) {
        onCancel();
      } else {
        navigate('/reports');
      }
    } catch (err) {
      console.error('Failed to cancel report:', err);
      toast({
        title: "Failed to Cancel",
        description: "Please try again or contact support",
        variant: "destructive"
      });
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    const fetchProgress = async () => {
      const { data, error } = await supabase
        .from('report_progress')
        .select('*')
        .eq('slug', reportSlug)
        .single();

      if (error) {
        console.error('Error fetching progress:', error);
        setError('Failed to load progress');
        return;
      }

      if (data) {
        setProgress(data as ReportProgress);
        if (data.stage === 'complete' && onComplete) {
          onComplete();
        }
      }
    };

    fetchProgress();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`report-progress:${reportSlug}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'report_progress',
          filter: `slug=eq.${reportSlug}`
        },
        (payload) => {
          console.log('Progress update:', payload);
          const newProgress = payload.new as ReportProgress;
          setProgress(newProgress);
          
          if (newProgress.stage === 'complete' && onComplete) {
            onComplete();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [reportSlug, onComplete]);

  if (error) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 text-destructive">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      </Card>
    );
  }

  if (!progress) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading progress...</span>
        </div>
      </Card>
    );
  }

  const Icon = stageIcons[progress.stage];
  const isComplete = progress.stage === 'complete';

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <Card className="p-6 space-y-6">
      {/* Queue Position Alert */}
      {queuePosition && queuePosition > 0 && (
        <Alert className="border-primary/50 bg-primary/5">
          <Clock className="h-4 w-4 text-primary" />
          <AlertDescription className="ml-2">
            <div className="space-y-1">
              <p className="font-medium">You're in the queue</p>
              <p className="text-sm text-muted-foreground">
                Position: #{queuePosition} • Estimated wait: ~{estimatedMinutes || 'calculating'} min
              </p>
              <p className="text-xs text-muted-foreground">
                We process up to 3 reports simultaneously. Your report will start soon.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon className={`h-6 w-6 ${isComplete ? 'text-green-500' : 'animate-pulse'}`} />
          <div>
            <h3 className="font-semibold text-lg">{stageLabels[progress.stage]}</h3>
            <p className="text-sm text-muted-foreground">{stageDescriptions[progress.stage]}</p>
          </div>
        </div>
        {!isComplete && progress.estimated_time_remaining > 0 && (
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Estimated time</div>
            <div className="font-semibold">{formatTime(progress.estimated_time_remaining)}</div>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <Progress value={progress.progress} className="h-3" />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{progress.progress}% complete</span>
          {progress.current_section && (
            <span className="italic">{progress.current_section}</span>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      {progress.stage !== 'initializing' && (
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Tool Calls</div>
            <div className="font-semibold text-lg">
              {progress.tool_calls_completed}/{progress.tool_calls_total}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Sections</div>
            <div className="font-semibold text-lg">
              {progress.sections_complete}/{progress.sections_total}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Charts</div>
            <div className="font-semibold text-lg">
              {progress.charts_generated}/{progress.charts_target}
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!isComplete && (
        <div className="pt-4 border-t flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => navigate('/reports')}
          >
            View Reports Page
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="flex-1 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-2" />
                    Cancel Report
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel Report Generation?</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to cancel this report? This action cannot be undone and you'll need to start over if you want to generate this report later.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Generating</AlertDialogCancel>
                <AlertDialogAction onClick={handleCancelReport} className="bg-destructive hover:bg-destructive/90">
                  Cancel Report
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {/* Manual Navigation Button */}
      {isComplete && (
        <div className="pt-4 border-t">
          <a
            href={`/dashboard/${reportSlug}`}
            className="block w-full py-2 px-4 bg-primary text-primary-foreground rounded-md text-center font-semibold hover:bg-primary/90 transition-colors"
          >
            View Completed Report
          </a>
        </div>
      )}

      {/* Stage Progress Indicators */}
      <div className="flex items-center justify-between pt-4 border-t">
        {(['initializing', 'research', 'generation', 'validation', 'complete'] as const).map((stage) => {
          const stageIndex = ['initializing', 'research', 'generation', 'validation', 'complete'].indexOf(progress.stage);
          const currentIndex = ['initializing', 'research', 'generation', 'validation', 'complete'].indexOf(stage);
          const isActive = currentIndex === stageIndex;
          const isPast = currentIndex < stageIndex;
          
          return (
            <div key={stage} className="flex flex-col items-center">
              <div 
                className={`w-3 h-3 rounded-full ${
                  isPast ? 'bg-green-500' : 
                  isActive ? 'bg-primary animate-pulse' : 
                  'bg-muted'
                }`}
              />
              <span className={`text-xs mt-1 ${isActive ? 'font-semibold' : 'text-muted-foreground'}`}>
                {stage.charAt(0).toUpperCase() + stage.slice(1)}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
