import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronRight, ChevronDown, FileText, BarChart, Table } from "lucide-react";
import type { DataSource } from "./types";

interface DataSourceBrowserProps {
  onSelect: (dataSource: DataSource) => void;
  selectedSource: DataSource | null;
}

export function DataSourceBrowser({ onSelect, selectedSource }: DataSourceBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedReports, setExpandedReports] = useState<Set<string>>(new Set());

  // Fetch user's reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ["user-reports"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("report")
        .select("id, slug, title, content")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
  });

  const toggleReport = (reportId: string) => {
    const newExpanded = new Set(expandedReports);
    if (newExpanded.has(reportId)) {
      newExpanded.delete(reportId);
    } else {
      newExpanded.add(reportId);
    }
    setExpandedReports(newExpanded);
  };

  const extractDataSources = (content: any) => {
    if (!content) return { charts: [], tables: [], sections: [] };

    const charts: any[] = [];
    const tables: any[] = [];
    const sections: any[] = [];

    // Parse content to find charts, tables, and sections
    if (content.component) {
      const findElements = (node: any, path: string[] = []) => {
        if (!node) return;

        // Check if it's a chart component
        if (node.component?.includes("Chart") || node.component?.includes("Radar") || 
            node.component?.includes("Bar") || node.component?.includes("Line")) {
          charts.push({
            id: `chart-${charts.length}`,
            type: node.component,
            title: node.props?.title || `Chart ${charts.length + 1}`,
            path: [...path, node.component],
          });
        }

        // Check if it's a table
        if (node.component === "Table" || node.component?.includes("Table")) {
          tables.push({
            id: `table-${tables.length}`,
            title: node.props?.title || `Table ${tables.length + 1}`,
            path: [...path, "table"],
          });
        }

        // Check if it's a section
        if (node.component === "Section" || node.props?.title) {
          sections.push({
            id: `section-${sections.length}`,
            title: node.props?.title || `Section ${sections.length + 1}`,
            path: [...path, "section"],
          });
        }

        // Recurse through children
        if (node.props?.children) {
          const children = Array.isArray(node.props.children) ? node.props.children : [node.props.children];
          children.forEach((child: any, index: number) => {
            findElements(child, [...path, `child-${index}`]);
          });
        }
      };

      findElements(content.component);
    }

    return { charts, tables, sections };
  };

  const filteredReports = reports?.filter((report) =>
    report.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-3">Data Sources</h2>
        <Input
          placeholder="Search reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery((e.target as any).value)}
          className="w-full"
        />
      </div>

      <ScrollArea className="flex-1 p-4">
        {isLoading && (
          <div className="text-center py-8 text-muted-foreground">
            Loading reports...
          </div>
        )}

        {!isLoading && filteredReports?.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>No reports found</p>
            <p className="text-sm mt-2">
              Generate reports in the Builder tab first
            </p>
          </div>
        )}

        <div className="space-y-2">
          {filteredReports?.map((report) => {
            const isExpanded = expandedReports.has(report.id);
            const { charts, tables, sections } = extractDataSources(report.content);

            return (
              <Card key={report.id} className="p-3">
                <button
                  onClick={() => toggleReport(report.id)}
                  className="w-full flex items-center gap-2 text-left hover:bg-muted/50 rounded p-2 transition-colors"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 flex-shrink-0" />
                  )}
                  <FileText className="h-4 w-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {report.title || report.slug}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {charts.length} charts, {tables.length} tables
                    </p>
                  </div>
                </button>

                {isExpanded && (
                  <div className="ml-6 mt-2 space-y-1">
                    {charts.map((chart) => (
                      <button
                        key={chart.id}
                        onClick={() =>
                          onSelect({
                            report_id: report.id,
                            chart_id: chart.id,
                          })
                        }
                        className={`w-full flex items-center gap-2 text-left p-2 rounded text-sm hover:bg-muted transition-colors ${
                          selectedSource?.report_id === report.id &&
                          selectedSource?.chart_id === chart.id
                            ? "bg-primary/10"
                            : ""
                        }`}
                      >
                        <BarChart className="h-3 w-3" />
                        <span className="truncate">{chart.title}</span>
                      </button>
                    ))}

                    {tables.map((table) => (
                      <button
                        key={table.id}
                        onClick={() =>
                          onSelect({
                            report_id: report.id,
                            table_id: table.id,
                          })
                        }
                        className={`w-full flex items-center gap-2 text-left p-2 rounded text-sm hover:bg-muted transition-colors ${
                          selectedSource?.report_id === report.id &&
                          selectedSource?.table_id === table.id
                            ? "bg-primary/10"
                            : ""
                        }`}
                      >
                        <Table className="h-3 w-3" />
                        <span className="truncate">{table.title}</span>
                      </button>
                    ))}

                    {sections.map((section) => (
                      <button
                        key={section.id}
                        onClick={() =>
                          onSelect({
                            report_id: report.id,
                            section_id: section.id,
                          })
                        }
                        className={`w-full flex items-center gap-2 text-left p-2 rounded text-sm hover:bg-muted transition-colors ${
                          selectedSource?.report_id === report.id &&
                          selectedSource?.section_id === section.id
                            ? "bg-primary/10"
                            : ""
                        }`}
                      >
                        <FileText className="h-3 w-3" />
                        <span className="truncate">{section.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
