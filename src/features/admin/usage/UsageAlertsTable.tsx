import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, Bell } from "lucide-react";
import { useUsageAlerts, useUpdateUsageAlert } from "./hooks";
import type { TablesUpdate } from "@/integrations/supabase/types";

interface AlertEdit {
  id: string;
  threshold_percent?: number;
  notify_user?: boolean;
  notify_admin?: boolean;
  is_active?: boolean;
}

const alertTypeLabels: Record<string, string> = {
  quota_warning: "Quota Warning",
  quota_critical: "Quota Critical",
  quota_exhausted: "Quota Exhausted",
  unusual_activity: "Unusual Activity",
};

export function UsageAlertsTable() {
  const { data: alerts, isPending } = useUsageAlerts();
  const updateAlert = useUpdateUsageAlert();
  const [edits, setEdits] = useState<Record<string, AlertEdit>>({});

  const handleChange = (id: string, field: keyof AlertEdit, value: number | boolean) => {
    setEdits(prev => ({
      ...prev,
      [id]: { ...prev[id], id, [field]: value }
    }));
  };

  const handleSave = () => {
    const updates = Object.values(edits);
    if (updates.length === 0) return;

    Promise.all(
      updates.map(({ id, ...update }) => 
        updateAlert.mutateAsync({ id, ...update } as { id: string } & TablesUpdate<"usage_alerts">)
      )
    ).then(() => setEdits({}));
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Usage Alert Settings
        </CardTitle>
        <CardDescription>
          Configure when to send alerts about user credit usage
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Alert Type</TableHead>
              <TableHead>Threshold %</TableHead>
              <TableHead>Notify User</TableHead>
              <TableHead>Notify Admin</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {alerts?.map((alert) => {
              const edit = edits[alert.id];
              const threshold = edit?.threshold_percent ?? alert.threshold_percent;
              const notifyUser = edit?.notify_user ?? alert.notify_user;
              const notifyAdmin = edit?.notify_admin ?? alert.notify_admin;
              const isActive = edit?.is_active ?? alert.is_active;

              return (
                <TableRow key={alert.id}>
                  <TableCell>
                    <Badge variant="outline">
                      {alertTypeLabels[alert.alert_type] || alert.alert_type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={threshold}
                        onChange={(e) => handleChange(alert.id, "threshold_percent", parseInt(e.target.value) || 0)}
                        className="w-20"
                        disabled={alert.alert_type === 'unusual_activity'}
                      />
                      <span className="text-muted-foreground">%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={notifyUser ?? false}
                      onCheckedChange={(checked) => handleChange(alert.id, "notify_user", checked)}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={notifyAdmin ?? false}
                      onCheckedChange={(checked) => handleChange(alert.id, "notify_admin", checked)}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={isActive ?? true}
                      onCheckedChange={(checked) => handleChange(alert.id, "is_active", checked)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {hasChanges && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={updateAlert.isPending}>
              {updateAlert.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
