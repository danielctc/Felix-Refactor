import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileJson, FileText, Eye } from "lucide-react";

interface ReportOutputPreviewProps {
  reportType: {
    id: string;
    name: string;
    description: string | null;
    chart_config?: any;
  };
}

export function ReportOutputPreview({ reportType }: ReportOutputPreviewProps) {
  // Define expected output structure based on report type
  const getExpectedStructure = () => {
    return {
      metadata: {
        reportType: reportType.name,
        generatedAt: "ISO timestamp",
        version: "string"
      },
      executive_summary: {
        type: "string",
        description: "High-level overview of findings",
        required: true
      },
      key_findings: {
        type: "array<object>",
        description: "Main insights and discoveries",
        structure: {
          title: "string",
          description: "string",
          severity: "low | medium | high | critical",
          impact: "string"
        }
      },
      detailed_analysis: {
        type: "object",
        description: "In-depth analysis sections",
        flexible: true
      },
      recommendations: {
        type: "array<object>",
        description: "Actionable recommendations",
        structure: {
          title: "string",
          description: "string",
          priority: "low | medium | high",
          effort: "low | medium | high",
          timeline: "string"
        }
      },
      charts_and_visualizations: {
        type: "array<object>",
        description: "Data visualizations",
        structure: {
          type: "bar | line | pie | radar | area",
          title: "string",
          data: "array",
          config: "object (optional)"
        }
      },
      appendix: {
        type: "object",
        description: "Supporting materials and references",
        flexible: true
      }
    };
  };

  const structure = getExpectedStructure();

  const exampleOutput = {
    metadata: {
      reportType: reportType.name,
      generatedAt: new Date().toISOString(),
      version: "1.0.0"
    },
    executive_summary: "This is a comprehensive analysis report...",
    key_findings: [
      {
        title: "Critical Infrastructure Gap",
        description: "Analysis reveals significant infrastructure limitations...",
        severity: "high",
        impact: "Potential 30% performance degradation under peak load"
      }
    ],
    recommendations: [
      {
        title: "Implement Load Balancing",
        description: "Deploy auto-scaling load balancers across multiple regions...",
        priority: "high",
        effort: "medium",
        timeline: "2-3 months"
      }
    ],
    charts_and_visualizations: [
      {
        type: "bar",
        title: "Performance Metrics Comparison",
        data: [
          { category: "Response Time", current: 250, target: 100 },
          { category: "Throughput", current: 5000, target: 10000 }
        ]
      }
    ]
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5" />
          Expected Report Output
        </CardTitle>
        <CardDescription>
          Structure and format of reports generated for {reportType.name}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="structure" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="structure" className="gap-2">
              <FileText className="h-4 w-4" />
              Structure
            </TabsTrigger>
            <TabsTrigger value="example" className="gap-2">
              <Eye className="h-4 w-4" />
              Example
            </TabsTrigger>
            <TabsTrigger value="schema" className="gap-2">
              <FileJson className="h-4 w-4" />
              JSON Schema
            </TabsTrigger>
          </TabsList>

          <TabsContent value="structure" className="space-y-4 mt-4">
            <ScrollArea className="h-[500px] w-full rounded-md border p-4">
              <div className="space-y-4">
                {Object.entries(structure).map(([key, value]: [string, any]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <code className="text-sm font-semibold bg-muted px-2 py-1 rounded">
                        {key}
                      </code>
                      <Badge variant="outline" className="text-xs">
                        {value.type}
                      </Badge>
                      {value.required && (
                        <Badge variant="destructive" className="text-xs">
                          required
                        </Badge>
                      )}
                      {value.flexible && (
                        <Badge variant="secondary" className="text-xs">
                          flexible
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground ml-4">
                      {value.description}
                    </p>
                    {value.structure && (
                      <div className="ml-8 space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground">Fields:</p>
                        <pre className="text-xs bg-muted p-2 rounded">
                          {JSON.stringify(value.structure, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="example" className="mt-4">
            <ScrollArea className="h-[500px] w-full rounded-md border">
              <pre className="p-4 text-xs">
                {JSON.stringify(exampleOutput, null, 2)}
              </pre>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="schema" className="mt-4">
            <ScrollArea className="h-[500px] w-full rounded-md border">
              <pre className="p-4 text-xs">
                {JSON.stringify(
                  {
                    $schema: "http://json-schema.org/draft-07/schema#",
                    type: "object",
                    properties: structure,
                    required: Object.entries(structure)
                      .filter(([_, v]: [string, any]) => v.required)
                      .map(([k]) => k)
                  },
                  null,
                  2
                )}
              </pre>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        {reportType.chart_config && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="text-sm font-semibold mb-2">Chart Configuration</h4>
            <ScrollArea className="h-[200px] w-full rounded-md border">
              <pre className="p-4 text-xs">
                {JSON.stringify(reportType.chart_config, null, 2)}
              </pre>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
