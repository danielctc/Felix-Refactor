import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CostBreakdownProps } from "@/features/dashboards/c1/types";

export function CostBreakdownCard({ items, total, currency }: CostBreakdownProps) {
  const glassmorphism = useMemo(() => {
    const variants = ['blue-teal', 'purple-pink', 'gold-orange'] as const;
    return variants[Math.floor(Math.random() * variants.length)];
  }, []);

  return (
    <Card glassmorphism={glassmorphism}>
      <CardHeader>
        <CardTitle>Cost Breakdown</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {typeof total === "number" && (
          <div className="text-lg font-semibold">
            Total: {currency || "$"}
            {total.toLocaleString()}
          </div>
        )}
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No cost data available.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Period</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={`${item.label}-${index}`}>
                  <TableCell className="font-medium">{item.label}</TableCell>
                  <TableCell className="text-right">
                    {currency || "$"}
                    {item.amount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{item.period || ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
