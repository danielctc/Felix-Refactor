import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { fetchWeightConfig, updateWeightConfig } from "../api";

const FIELDS: { key: "tag_match_weight" | "freshness_weight" | "engagement_weight" | "sponsored_weight"; label: string; helper: string }[] = [
  {
    key: "tag_match_weight",
    label: "Tag Match",
    helper: "Boost partners that overlap with a user's interest tags.",
  },
  {
    key: "freshness_weight",
    label: "Freshness",
    helper: "Prioritize partners that have engaged recently.",
  },
  {
    key: "engagement_weight",
    label: "Engagement",
    helper: "Weight based on the partner's engagement score.",
  },
  {
    key: "sponsored_weight",
    label: "Sponsored",
    helper: "Additional boost for sponsored partners.",
  },
];

export function WeightConfigForm() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["partner-weight-config"],
    queryFn: fetchWeightConfig,
  });

  const [values, setValues] = useState<Record<string, number>>({});

  useEffect(() => {
    if (data) {
      setValues({
        tag_match_weight: data.tag_match_weight,
        freshness_weight: data.freshness_weight,
        engagement_weight: data.engagement_weight,
        sponsored_weight: data.sponsored_weight,
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: () =>
      updateWeightConfig({
        tag_match_weight: values.tag_match_weight,
        freshness_weight: values.freshness_weight,
        engagement_weight: values.engagement_weight,
        sponsored_weight: values.sponsored_weight,
      }),
    onSuccess: () => {
      toast.success("Weighting updated");
      queryClient.invalidateQueries({ queryKey: ["partner-weight-config"] });
    },
    onError: (mutationError) => {
      console.error(mutationError);
      toast.error("Unable to save weightings");
    },
  });

  const handleChange = (key: string, value: string) => {
    const parsed = Number(value);
    setValues((prev) => ({ ...prev, [key]: Number.isNaN(parsed) ? 0 : parsed }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Partner Ranking Weights</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="text-sm text-muted-foreground">Loading configuration…</div>
        )}
        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            Unable to load weight configuration.
          </div>
        )}
        {!isLoading && !error && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <div>
                  <Label htmlFor={field.key}>{field.label}</Label>
                  <p className="text-xs text-muted-foreground">{field.helper}</p>
                </div>
                <Input
                  id={field.key}
                  type="number"
                  step="0.01"
                  min="0"
                  value={values[field.key] ?? 0}
                  onChange={(event) => handleChange(field.key, event.target.value)}
                />
              </div>
            ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
