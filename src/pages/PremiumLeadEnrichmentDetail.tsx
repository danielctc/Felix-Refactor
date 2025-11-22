import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { 
  Loader2, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Download, 
  ArrowLeft,
  Building2,
  Globe,
  Users,
  MapPin,
  DollarSign,
  Mail,
  Phone,
  Linkedin,
  Calendar
} from "lucide-react";

export default function PremiumLeadEnrichmentDetail() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const { data: job, refetch } = useQuery({
    queryKey: ["lead-enrichment-job", jobId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lead_enrichment_jobs")
        .select("*")
        .eq("id", jobId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    refetchInterval: (query) => {
      // Refetch every 5 seconds while processing
      return query.state.data?.status === "processing" || query.state.data?.status === "queued" ? 5000 : false;
    },
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["lead-enrichment-rows", jobId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lead_enrichment_rows")
        .select("*")
        .eq("job_id", jobId)
        .order("row_number");

      if (error) throw error;
      return data;
    },
    enabled: !!job,
  });

  const exportToCSV = () => {
    if (!rows.length) return;

    const headers = [
      "Company Name",
      "Website",
      "Industry",
      "Employee Count",
      "Headquarters",
      "Revenue Range",
      "Description",
      "Contact Email",
      "Contact Phone",
      "LinkedIn",
      "Founded Year",
      "Status",
    ];

    const csvRows = rows.map((row) => [
      row.company_name || "",
      row.website || "",
      row.industry || "",
      row.employee_count || "",
      row.headquarters || "",
      row.revenue_range || "",
      row.description || "",
      row.contact_email || "",
      row.contact_phone || "",
      row.linkedin_url || "",
      row.founded_year || "",
      row.enrichment_status || "",
    ]);

    const csv = [
      headers.join(","),
      ...csvRows.map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enriched-leads-${jobId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!job) {
    return (
      <DashboardLayout>
        <DashboardPage title="Lead Enrichment" description="Loading job details...">
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
          </Card>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title={job.name}
        description="View enrichment results and export data"
        breadcrumbs={[
          { label: "Premium", href: "/premium/prospects" },
          { label: "Lead Enrichment", href: "/premium/lead-enrichment" },
          { label: job.name },
        ]}
      >
        <div className="space-y-6">
          {/* Header Actions */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => navigate("/premium/lead-enrichment")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Upload
            </Button>
            <Button
              onClick={exportToCSV}
              disabled={job.status !== "complete" || rows.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Export to CSV
            </Button>
          </div>

          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle>Enrichment Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {job.status === "queued" && (
                <Alert>
                  <Clock className="h-4 w-4" />
                  <AlertDescription>
                    Your enrichment is queued. Processing will begin shortly...
                  </AlertDescription>
                </Alert>
              )}

              {job.status === "processing" && (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertDescription>
                    Enriching {job.uploaded_row_count} leads... {job.enriched_row_count} complete
                  </AlertDescription>
                </Alert>
              )}

              {job.status === "complete" && (
                <Alert className="border-green-500">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <AlertDescription>
                    Enrichment complete! {job.enriched_row_count} leads enriched successfully.
                    {job.failed_row_count > 0 && ` ${job.failed_row_count} failed.`}
                  </AlertDescription>
                </Alert>
              )}

              {job.status === "failed" && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    Enrichment failed. Please try again or contact support.
                  </AlertDescription>
                </Alert>
              )}

              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total Rows</p>
                  <p className="text-2xl font-bold">{job.uploaded_row_count}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Enriched</p>
                  <p className="text-2xl font-bold text-green-500">{job.enriched_row_count}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Failed</p>
                  <p className="text-2xl font-bold text-red-500">{job.failed_row_count}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    variant={
                      job.status === "complete"
                        ? "default"
                        : job.status === "failed"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {job.status}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Results Table */}
          {rows.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Enriched Data</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {rows.map((row) => (
                    <Card key={row.id} className="overflow-hidden">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-5 w-5 text-primary" />
                            <CardTitle className="text-lg">{row.company_name || "Unknown Company"}</CardTitle>
                          </div>
                          <Badge
                            variant={
                              row.enrichment_status === "enriched"
                                ? "default"
                                : row.enrichment_status === "failed"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {row.enrichment_status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {row.website && (
                          <div className="flex items-center gap-2 text-sm">
                            <Globe className="h-4 w-4 text-muted-foreground" />
                            <a href={row.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                              {row.website}
                            </a>
                          </div>
                        )}
                        {row.industry && (
                          <div className="flex items-center gap-2 text-sm">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span>{row.industry}</span>
                          </div>
                        )}
                        {row.employee_count && (
                          <div className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span>{row.employee_count} employees</span>
                          </div>
                        )}
                        {row.headquarters && (
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>{row.headquarters}</span>
                          </div>
                        )}
                        {row.revenue_range && (
                          <div className="flex items-center gap-2 text-sm">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span>{row.revenue_range}</span>
                          </div>
                        )}
                        {row.founded_year && (
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span>Founded {row.founded_year}</span>
                          </div>
                        )}
                        {row.contact_email && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <a href={`mailto:${row.contact_email}`} className="text-primary hover:underline">
                              {row.contact_email}
                            </a>
                          </div>
                        )}
                        {row.contact_phone && (
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span>{row.contact_phone}</span>
                          </div>
                        )}
                        {row.linkedin_url && (
                          <div className="flex items-center gap-2 text-sm">
                            <Linkedin className="h-4 w-4 text-muted-foreground" />
                            <a href={row.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                              LinkedIn
                            </a>
                          </div>
                        )}
                        {row.description && (
                          <div className="col-span-full text-sm text-muted-foreground">
                            <p className="line-clamp-2">{row.description}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
