import { useParams, Navigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Download, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function PremiumProspectDetail() {
  const { listId } = useParams();
  const queryClient = useQueryClient();

  const { data: list, isLoading } = useQuery({
    queryKey: ["prospect-list", listId],
    queryFn: async () => {
      const { data: listData, error: listError } = await supabase
        .from("prospect_lists")
        .select("*")
        .eq("id", listId)
        .single();

      if (listError) throw listError;

      const { data: resultsData, error: resultsError } = await supabase
        .from("prospect_results")
        .select("*")
        .eq("list_id", listId)
        .order("row_number", { ascending: true });

      if (resultsError) throw resultsError;

      return {
        ...listData,
        rows: resultsData || [],
      };
    },
    enabled: !!listId,
  });

  const refreshResultsMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('parallel-check-status', {
        body: { list_id: listId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prospect-list", listId] });
      toast.success("Results refreshed");
    },
    onError: (error: any) => {
      toast.error("Failed to refresh: " + (error.message || "Unknown error"));
    },
  });

  if (!listId) {
    return <Navigate to="/premium/prospects" replace />;
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Loading..." description="Please wait">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (!list) {
    return <Navigate to="/premium/prospects" replace />;
  }

  const exportCsv = () => {
    if (!list.rows.length) return;

    const firstRow = list.rows[0];
    const enrichedFields = firstRow.enriched_data
      ? Object.keys(firstRow.enriched_data as Record<string, any>)
      : [];

    const baseHeaders = [
      "Company name",
      "Website",
      "Description",
      "Location",
      "Sector",
      "Funding round",
      "Funding amount",
    ];

    const headers = [...baseHeaders, ...enrichedFields];

    const lines = list.rows.map((row) => {
      const baseFields = [
        row.company_name ?? row.name ?? "",
        row.website ?? "",
        row.description ?? "",
        row.location ?? "",
        row.sector ?? "",
        row.funding_round ?? "",
        row.funding_amount?.toString() ?? "",
      ];

      const enrichedValues = enrichedFields.map((field) => {
        const enrichedData = row.enriched_data as Record<string, any> | null;
        return enrichedData?.[field]?.toString() ?? "";
      });

      return [...baseFields, ...enrichedValues]
        .map((field) => `"${String(field).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${list.name}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title={list.name}
        description={`${list.rows.length} results • Status: ${list.status}`}
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Build Your Own Dataset", href: "/premium/prospects" },
          { label: list.name },
        ]}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex gap-2">
            {list.status === 'completed' && list.rows.length === 0 && (
              <Button
                onClick={() => refreshResultsMutation.mutate()}
                disabled={refreshResultsMutation.isPending}
                variant="outline"
              >
                {refreshResultsMutation.isPending ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Fetching Results...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh Results
                  </>
                )}
              </Button>
            )}
            <Button
              onClick={exportCsv}
              disabled={!list.rows.length}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {!list.rows.length ? (
          <div className="rounded-lg border border-border bg-muted/50 p-8 text-center">
            <p className="text-muted-foreground">
              {list.status === "running"
                ? "Results are being generated. Please check back shortly."
                : "No results found for this dataset."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Company</th>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Website</th>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Description</th>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Location</th>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Sector</th>
                  <th className="px-4 py-3 text-left font-medium text-foreground">Funding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {list.rows.map((row: any) => (
                  <tr key={row.id} className="hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {row.company_name || row.name}
                    </td>
                    <td className="px-4 py-3">
                      {row.website && (
                        <a
                          href={row.website}
                          className="text-primary hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {row.website}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">
                      {row.description}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{row.location}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.sector}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.funding_round && row.funding_amount
                        ? `${row.funding_round} • £${row.funding_amount.toLocaleString("en-GB")}`
                        : row.funding_round || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardPage>
    </DashboardLayout>
  );
}
