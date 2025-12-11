import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save } from "lucide-react";
import { useTierLimits, useUpdateTierLimit } from "./hooks";
import type { TablesUpdate } from "@/integrations/supabase/types";

interface TierEdit {
  id: string;
  monthly_credits?: number;
  daily_credits?: number;
  max_reports_per_day?: number | null;
  is_active?: boolean;
}

const tierColors: Record<string, string> = {
  free: "bg-muted text-muted-foreground",
  pro: "bg-primary/10 text-primary",
  enterprise: "bg-chart-1/10 text-chart-1",
};

export function TierLimitsTable() {
  const { data: tiers, isPending } = useTierLimits();
  const updateTier = useUpdateTierLimit();
  const [edits, setEdits] = useState<Record<string, TierEdit>>({});

  const handleChange = (id: string, field: keyof TierEdit, value: number | boolean | null) => {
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
        updateTier.mutateAsync({ id, ...update } as { id: string } & TablesUpdate<"tier_limits">)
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
        <CardTitle>Subscription Tier Limits</CardTitle>
        <CardDescription>
          Configure credit limits for each subscription tier
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tier</TableHead>
              <TableHead>Monthly Credits</TableHead>
              <TableHead>Daily Credits</TableHead>
              <TableHead>Max Reports/Day</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tiers?.map((tier) => {
              const edit = edits[tier.id];
              const monthly = edit?.monthly_credits ?? tier.monthly_credits;
              const daily = edit?.daily_credits ?? tier.daily_credits;
              const maxReports = edit?.max_reports_per_day ?? tier.max_reports_per_day;
              const isActive = edit?.is_active ?? tier.is_active;

              return (
                <TableRow key={tier.id}>
                  <TableCell>
                    <Badge className={tierColors[tier.tier] || ""}>
                      {tier.tier.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={monthly}
                      onChange={(e) => handleChange(tier.id, "monthly_credits", parseInt(e.target.value) || 0)}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={daily}
                      onChange={(e) => handleChange(tier.id, "daily_credits", parseInt(e.target.value) || 0)}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={maxReports ?? ""}
                      placeholder="Unlimited"
                      onChange={(e) => handleChange(tier.id, "max_reports_per_day", e.target.value ? parseInt(e.target.value) : null)}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={isActive ?? true}
                      onCheckedChange={(checked) => handleChange(tier.id, "is_active", checked)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {hasChanges && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={updateTier.isPending}>
              {updateTier.isPending ? (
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
