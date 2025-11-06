import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, Info } from "lucide-react";
import { useReportCosts, useBulkUpdateReportCosts } from "./hooks";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { TablesUpdate } from "@/integrations/supabase/types";

interface CostEdit {
  id: string;
  base_credits?: number;
  enabled?: boolean;
}

export function ReportCostsTable() {
  const { data: costs, isPending } = useReportCosts();
  const bulkUpdate = useBulkUpdateReportCosts();
  const [edits, setEdits] = useState<Record<string, CostEdit>>({});

  const handleCreditChange = (id: string, value: string) => {
    const credits = parseInt(value, 10);
    if (isNaN(credits) || credits < 0) return;
    
    setEdits(prev => ({
      ...prev,
      [id]: { ...prev[id], id, base_credits: credits }
    }));
  };

  const handleEnabledToggle = (id: string, enabled: boolean) => {
    setEdits(prev => ({
      ...prev,
      [id]: { ...prev[id], id, enabled }
    }));
  };

  const handleSave = () => {
    const updates = Object.values(edits).filter(edit => 
      edit.base_credits !== undefined || edit.enabled !== undefined
    ) as Array<{ id: string } & TablesUpdate<"report_costs">>;
    
    if (updates.length === 0) return;
    
    bulkUpdate.mutate(updates, {
      onSuccess: () => setEdits({})
    });
  };

  const hasChanges = Object.keys(edits).length > 0;

  if (isPending) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  // Group costs by report type
  const groupedCosts = costs?.reduce((acc, cost) => {
    if (!acc[cost.report_type]) {
      acc[cost.report_type] = [];
    }
    acc[cost.report_type].push(cost);
    return acc;
  }, {} as Record<string, typeof costs>);

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Credit Configuration</AlertTitle>
        <AlertDescription>
          Configure the credit costs for each report type and detail level. 
          Base credits are charged upfront, and additional credits may be charged for enrichment insights.
        </AlertDescription>
      </Alert>

      {Object.entries(groupedCosts || {}).map(([reportType, typeCosts]) => (
        <Card key={reportType}>
          <CardHeader>
            <CardTitle className="capitalize">{reportType} Reports</CardTitle>
            <CardDescription>
              Configure credit costs for different detail levels
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Detail Level</TableHead>
                  <TableHead>Base Credits</TableHead>
                  <TableHead>Per Insight</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {typeCosts.map((cost) => {
                  const edit = edits[cost.id];
                  const currentCredits = edit?.base_credits !== undefined ? edit.base_credits : cost.base_credits;
                  const currentEnabled = edit?.enabled !== undefined ? edit.enabled : cost.enabled;
                  
                  return (
                    <TableRow key={cost.id}>
                      <TableCell className="font-medium capitalize">
                        {cost.detail_level}
                        {cost.detail_level === 'brief' && (
                          <Badge variant="secondary" className="ml-2">Quick</Badge>
                        )}
                        {cost.detail_level === 'balanced' && (
                          <Badge variant="secondary" className="ml-2">Standard</Badge>
                        )}
                        {cost.detail_level === 'comprehensive' && (
                          <Badge variant="secondary" className="ml-2">Deep</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          value={currentCredits}
                          onChange={(e) => handleCreditChange(cost.id, e.target.value)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {cost.rube_per_insight_credits || 0.1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={currentEnabled}
                            onCheckedChange={(checked) => handleEnabledToggle(cost.id, checked)}
                          />
                          <span className="text-sm text-muted-foreground">
                            {currentEnabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}

      {hasChanges && (
        <div className="flex justify-end">
          <Button 
            onClick={handleSave}
            disabled={bulkUpdate.isPending}
          >
            {bulkUpdate.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );
}
