import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, FileText, TrendingUp, Download, Mail, Loader2 } from "lucide-react";

export default function Dashboard() {
  const [slug, setSlug] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    if (!slug) {
      toast({
        title: "Missing report slug",
        description: "Enter the report slug you want to export.",
        variant: "destructive",
      });
      return;
    }

    setExportLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("export", {
        body: { slug },
      });

      if (error) {
        throw error;
      }

      const signedUrl = (data as { signedUrl?: string })?.signedUrl;

      toast({
        title: "Export complete",
        description: signedUrl
          ? "Your PDF export is ready. It will open in a new tab."
          : "The report export completed successfully.",
      });

      if (signedUrl) {
        globalThis.open?.(signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!slug || !recipientEmail) {
      toast({
        title: "Missing information",
        description: "Provide both the report slug and a recipient email.",
        variant: "destructive",
      });
      return;
    }

    setEmailLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("email-summary", {
        body: {
          slug,
          to: recipientEmail,
        },
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Summary email sent",
        description: `Delivery queued successfully${
          (data as { emailId?: string })?.emailId ? " (Ref #" + (data as { emailId?: string }).emailId + ")" : ""
        }`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Email failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome to your Universal Technology Report dashboard
            </p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Report
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Report Actions</CardTitle>
            <CardDescription>Export dashboards and send summary emails using Supabase Functions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="report-slug">Report slug</Label>
                <Input
                  id="report-slug"
                  placeholder="e.g. universal-tech-update"
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recipient-email">Recipient email</Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="team@example.com"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleExport} disabled={exportLoading || !slug}>
                {exportLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export PDF
              </Button>
              <Button
                variant="outline"
                onClick={handleSendEmail}
                disabled={emailLoading || !slug || !recipientEmail}
              >
                {emailLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="mr-2 h-4 w-4" />
                )}
                Send summary email
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                No reports created yet
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Events tracked this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Partners</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Active partners
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>Your recently generated technology reports</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No reports yet. Create your first report to get started.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
