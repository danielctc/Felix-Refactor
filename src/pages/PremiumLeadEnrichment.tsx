import { type ChangeEvent, type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, FileText } from "lucide-react";
import { useMutation } from "@tanstack/react-query";

type ParsedRow = Record<string, string>;

export default function PremiumLeadEnrichment() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: premiumStatus } = usePremiumStatus();
  const [fileName, setFileName] = useState<string>("");
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [mappings, setMappings] = useState({
    company_name: "",
    website: "",
    notes: "",
  });

  // Check premium access
  if (!premiumStatus?.isPremium) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Lead Enrichment"
          description="Bulk lead enrichment requires premium access"
          breadcrumbs={[
            { label: "Premium", href: "/premium/prospects" },
            { label: "Lead Enrichment" },
          ]}
        >
          <Card>
            <CardHeader>
              <CardTitle>Premium Feature</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-muted-foreground">
                This feature requires premium access. Please request premium access to unlock bulk lead enrichment.
              </p>
              <Button asChild>
                <a href="mailto:success@disruptive.live?subject=Premium%20Access%20Request">
                  Request Premium Access
                </a>
              </Button>
            </CardContent>
          </Card>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n").filter(line => line.trim());
      
      if (lines.length < 2) {
        toast({
          title: "Invalid CSV",
          description: "CSV file must contain headers and at least one row",
          variant: "destructive",
        });
        return;
      }

      // Parse headers
      const headers = lines[0].split(",").map(h => h.trim().replace(/"/g, ""));
      setColumns(headers);

      // Auto-detect columns
      const companyCol = headers.find(h => 
        h.toLowerCase().includes("company") || h.toLowerCase().includes("name")
      );
      const websiteCol = headers.find(h => 
        h.toLowerCase().includes("website") || h.toLowerCase().includes("url")
      );
      const notesCol = headers.find(h => 
        h.toLowerCase().includes("notes") || h.toLowerCase().includes("description")
      );

      setMappings({
        company_name: companyCol || headers[0] || "",
        website: websiteCol || headers[1] || "",
        notes: notesCol || headers[2] || "",
      });

      // Parse rows
      const rows: ParsedRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map(v => v.trim().replace(/"/g, ""));
        const row: ParsedRow = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || "";
        });
        rows.push(row);
      }

      setParsedData(rows);
      toast({
        title: "CSV Loaded",
        description: `Loaded ${rows.length} rows from ${file.name}`,
      });
    };

    reader.readAsText(file);
  };

  const enrichMutation = useMutation({
    mutationFn: async () => {
      // Map rows to lead format
      const leads = parsedData.map(row => ({
        company_name: row[mappings.company_name] || "",
        website: row[mappings.website] || "",
        notes: row[mappings.notes] || "",
        ...row, // Include all original data
      }));

      const { data, error } = await supabase.functions.invoke("parallel-lead-enrichment-upload", {
        body: {
          name: fileName,
          leads,
          mapping: mappings,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Enrichment Started",
        description: `Processing ${parsedData.length} leads. You'll be redirected to the results page.`,
      });
      navigate(`/premium/lead-enrichment/${data.jobId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Enrichment Failed",
        description: error.message || "Failed to start enrichment",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    
    if (parsedData.length === 0) {
      toast({
        title: "No Data",
        description: "Please upload a CSV file first",
        variant: "destructive",
      });
      return;
    }

    enrichMutation.mutate();
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Lead Enrichment"
        description="Upload a CSV, map your columns, and receive enriched rows in moments."
        breadcrumbs={[
          { label: "Premium", href: "/premium/prospects" },
          { label: "Lead Enrichment" },
        ]}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload CSV
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="csv-file">Select CSV File</Label>
                  <input
                    id="csv-file"
                    type="file"
                    accept=".csv"
                    className="mt-2 block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                    onChange={handleFile}
                  />
                  {fileName && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      {fileName} ({parsedData.length} rows)
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Column Mapping */}
          {columns.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Column Mapping</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <Label>Company Name Column</Label>
                    <Select
                      value={mappings.company_name}
                      onValueChange={(value) => setMappings({ ...mappings, company_name: value })}
                    >
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select column" />
                      </SelectTrigger>
                      <SelectContent>
                        {columns.map((col) => (
                          <SelectItem key={col} value={col}>
                            {col}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Website Column</Label>
                    <Select
                      value={mappings.website}
                      onValueChange={(value) => setMappings({ ...mappings, website: value })}
                    >
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select column" />
                      </SelectTrigger>
                      <SelectContent>
                        {columns.map((col) => (
                          <SelectItem key={col} value={col}>
                            {col}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Notes Column (Optional)</Label>
                    <Select
                      value={mappings.notes}
                      onValueChange={(value) => setMappings({ ...mappings, notes: value })}
                    >
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select column" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {columns.map((col) => (
                          <SelectItem key={col} value={col}>
                            {col}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Preview */}
          {parsedData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Preview (First 5 Rows)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        {columns.map((col) => (
                          <th key={col} className="px-4 py-2 text-left font-medium">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.slice(0, 5).map((row, i) => (
                        <tr key={i} className="border-b">
                          {columns.map((col) => (
                            <td key={col} className="px-4 py-2">
                              {row[col]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={parsedData.length === 0 || enrichMutation.isPending}
            className="w-full md:w-auto"
          >
            {enrichMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Starting Enrichment...
              </>
            ) : (
              `Start Enrichment (${parsedData.length} leads)`
            )}
          </Button>
        </form>
      </DashboardPage>
    </DashboardLayout>
  );
}
