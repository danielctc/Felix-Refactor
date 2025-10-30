import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  fetchPartners,
  Partner,
  updatePartnerSponsored,
} from "../api";

export function PartnerList() {
  const queryClient = useQueryClient();
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});

  const { data: partners, isLoading, error } = useQuery({
    queryKey: ["partners"],
    queryFn: fetchPartners,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, sponsored }: { id: string; sponsored: boolean }) =>
      updatePartnerSponsored(id, sponsored),
    onMutate: async ({ id, sponsored }) => {
      setOptimistic((prev) => ({ ...prev, [id]: sponsored }));
    },
    onError: (mutationError) => {
      console.error(mutationError);
      toast.error("Unable to update sponsored badge");
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
    onSuccess: () => {
      toast.success("Partner updated");
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
    onSettled: () => {
      setOptimistic({});
    },
  });

  const rows = useMemo<Partner[]>(() => partners ?? [], [partners]);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
        Unable to load partners. Please try again later.
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-md border bg-muted/40 p-6 text-center text-muted-foreground">
        No partners have been onboarded yet.
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Tags</TableHead>
            <TableHead>Last Active</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Sponsored</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((partner) => {
            const sponsored =
              optimistic[partner.id] ?? partner.sponsored ?? false;
            const lastActive = partner.last_active_at
              ? format(parseISO(partner.last_active_at), "MMM d, yyyy")
              : "Unknown";

            return (
              <TableRow key={partner.id} className="hover:bg-muted/50">
                <TableCell>
                  <div className="font-medium">{partner.name}</div>
                  {partner.description && (
                    <div className="text-sm text-muted-foreground">
                      {partner.description}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {partner.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                    {partner.tags.length === 0 && (
                      <span className="text-xs text-muted-foreground">No tags</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>{lastActive}</TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    {partner.hidden ? (
                      <Badge variant="destructive">Hidden</Badge>
                    ) : (
                      <Badge variant="outline">Visible</Badge>
                    )}
                    {partner.manual_veto_required && (
                      <Badge variant="secondary">Veto Review</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={sponsored}
                    onCheckedChange={(checked) =>
                      toggleMutation.mutate({ id: partner.id, sponsored: checked })
                    }
                    disabled={toggleMutation.isPending}
                    aria-label={`Toggle sponsored badge for ${partner.name}`}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
