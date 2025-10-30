import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DashboardData {
  slug: string;
  c1_response: any;
  updated_at: string;
}

export default function Dashboard() {
  const { slug } = useParams<{ slug: string }>();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { toast } = useToast();

  const loadDashboard = async () => {
    setLoading(false);
    setDashboard({
      slug: slug || "demo",
      c1_response: { message: "Dashboard will render here once data is available" },
      updated_at: new Date().toISOString()
    });
  };

  const handleRefresh = async () => {
    toast({
      title: "Coming soon",
      description: "Report refresh functionality will be available once the C1 API is configured."
    });
  };

  const handleExport = async () => {
    toast({
      title: "Coming soon",
      description: "PDF export will be available once configured."
    });
  };

  const handleEmail = async () => {
    toast({
      title: "Coming soon",
      description: "Email functionality will be available once Resend is configured."
    });
  };

  useEffect(() => {
    if (slug) {
      loadDashboard();
    }
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading report...</p>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-2">Report not found</h1>
          <p className="text-muted-foreground">The dashboard "{slug}" does not exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">
              {dashboard.slug} — Universal Report
            </h1>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4" />
                Export PDF
              </Button>
              <Button variant="outline" size="sm" onClick={handleEmail}>
                <Mail className="h-4 w-4" />
                Email
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="bg-card rounded-lg border p-6 mb-4">
          <h2 className="text-lg font-semibold mb-4">Report Preview</h2>
          <p className="text-muted-foreground mb-4">
            The C1 renderer will display the full interactive report here once API keys are configured.
          </p>
          <pre className="text-sm overflow-auto bg-muted p-4 rounded">
            {JSON.stringify(dashboard.c1_response, null, 2)}
          </pre>
        </div>

        <footer className="mt-8 text-center text-sm text-muted-foreground">
          Guide, not prescription.
        </footer>
      </main>
    </div>
  );
}
