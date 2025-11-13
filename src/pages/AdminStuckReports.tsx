import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

export default function AdminStuckReports() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [detecting, setDetecting] = useState(false);

  // Query stuck reports in dashboard
  const { data: stuckReports, isLoading } = useQuery({
    queryKey: ['stuck-reports'],
    queryFn: async () => {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      
      const { data, error } = await supabase
        .from('dashboard')
        .select('slug, updated_at, processing_status, processing_error, owner_id')
        .eq('processing_status', 'processing')
        .lt('updated_at', fifteenMinutesAgo)
        .order('updated_at', { ascending: true });

      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Mutation to run the detector
  const detectMutation = useMutation({
    mutationFn: async () => {
      setDetecting(true);
      const { data, error } = await supabase.functions.invoke('detect-stuck-reports');
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Detection Complete",
        description: data.message || `Processed ${data.count || 0} reports`,
      });
      queryClient.invalidateQueries({ queryKey: ['stuck-reports'] });
      setDetecting(false);
    },
    onError: (error: any) => {
      toast({
        title: "Detection Failed",
        description: error.message || "Failed to detect stuck reports",
        variant: "destructive",
      });
      setDetecting(false);
    },
  });

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Stuck Reports Detector</h1>
          <p className="text-muted-foreground mt-2">
            Automatically detect and mark reports stuck in processing for over 15 minutes
          </p>
        </div>
        <Button
          onClick={() => detectMutation.mutate()}
          disabled={detecting || detectMutation.isPending}
          size="lg"
        >
          {detecting || detectMutation.isPending ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Detecting...
            </>
          ) : (
            <>
              <AlertTriangle className="mr-2 h-4 w-4" />
              Run Detector Now
            </>
          )}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Currently Stuck Reports
          </CardTitle>
          <CardDescription>
            Reports that have been processing for over 15 minutes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading stuck reports...
            </div>
          ) : stuckReports && stuckReports.length > 0 ? (
            <div className="space-y-4">
              {stuckReports.map((report) => (
                <Card key={report.slug}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <code className="text-sm bg-muted px-2 py-1 rounded">
                            {report.slug}
                          </code>
                          <Badge variant="destructive">
                            Stuck for {formatDistanceToNow(new Date(report.updated_at))}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Status: {report.processing_status}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Last updated: {new Date(report.updated_at).toLocaleString()}
                        </div>
                        {report.processing_error && (
                          <div className="text-sm text-destructive">
                            Error: {report.processing_error}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 space-y-2">
              <CheckCircle className="h-12 w-12 text-success mx-auto" />
              <p className="text-muted-foreground">
                No stuck reports found! All reports are processing normally.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
          <CardDescription>
            Automatic detection and recovery for stuck reports
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-semibold">Automatic Detection</h4>
            <p className="text-sm text-muted-foreground">
              The detector function checks for reports that have been in "processing" status for over 15 minutes.
              You can run it manually using the button above, or set up a scheduled task to run it periodically.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold">What Happens When Detected</h4>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Report status is automatically changed to "failed"</li>
              <li>Dashboard processing status is updated to "failed"</li>
              <li>Progress tracker is updated with failure message</li>
              <li>Admin alerts are sent for monitoring</li>
              <li>Users can see the error and regenerate the report</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold">Setting Up Automation</h4>
            <p className="text-sm text-muted-foreground">
              To run this automatically, set up a cron job or scheduled task that calls the edge function:
            </p>
            <code className="block text-xs bg-muted p-3 rounded mt-2">
              POST https://awltjnhkkqamuvhommxk.supabase.co/functions/v1/detect-stuck-reports
            </code>
            <p className="text-xs text-muted-foreground mt-2">
              Recommended: Run every 5-10 minutes using GitHub Actions, Vercel Cron, or any cron service
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
