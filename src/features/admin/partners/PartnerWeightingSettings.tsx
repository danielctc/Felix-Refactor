import { useEffect, useMemo, useState } from "react";
import type { PostgrestError } from "@supabase/supabase-js";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePartnerWeights,
  useUpsertPartnerWeights,
  type PartnerWeights,
} from "@/features/partners";
import { toast } from "sonner";

const formatWeight = (value: number) => value.toFixed(2);

const isMissingTableError = (error: PostgrestError | null) => error?.code === "42P01";

const WEIGHT_FIELDS: Array<{
  key: keyof Omit<PartnerWeights, "id">;
  label: string;
  description: string;
}> = [
  {
    key: "tagMatchWeight",
    label: "Tag match",
    description: "Boost partners whose tags match the viewer's interests.",
  },
  {
    key: "freshnessWeight",
    label: "Freshness",
    description: "Control how heavily recent activity influences ranking.",
  },
  {
    key: "evidenceWeight",
    label: "Evidence",
    description: "Incorporate case studies, reviews, or other proof points.",
  },
  {
    key: "engagementWeight",
    label: "Engagement",
    description: "Weight ongoing partner engagement metrics.",
  },
  {
    key: "tierBoostWeight",
    label: "Tier boost",
    description: "Give priority to premium or strategic partner tiers.",
  },
];

export const PartnerWeightingSettings = () => {
  const {
    data: weights,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
  } = usePartnerWeights();
  const upsertWeights = useUpsertPartnerWeights();
  const [localWeights, setLocalWeights] = useState<PartnerWeights | null>(null);

  useEffect(() => {
    if (weights) {
      setLocalWeights(weights);
    }
  }, [weights]);

  const hasChanges = useMemo(() => {
    if (!weights || !localWeights) return false;
    return WEIGHT_FIELDS.some((field) => weights[field.key] !== localWeights[field.key]);
  }, [weights, localWeights]);

  const handleSliderChange = (key: keyof Omit<PartnerWeights, "id">) => (value: number[]) => {
    setLocalWeights((prev) => {
      const nextValue = value[0] ?? 0;
      if (!prev) {
        return weights ? { ...weights, [key]: nextValue } : null;
      }
      if (prev[key] === nextValue) {
        return prev;
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!localWeights) return;

    try {
      await upsertWeights.mutateAsync({ ...localWeights });
      toast.success("Partner weights saved");
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to save partner weights";
      toast.error(message);
    }
  };

  if (isError && isMissingTableError(error)) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Partner weights table not found</AlertTitle>
        <AlertDescription>
          The Supabase project is missing the <code className="mx-1 rounded bg-muted px-1">partner_weights</code>{" "}
          table. Apply the latest migrations and try again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>Partner weighting</CardTitle>
          <CardDescription>
            Tune how ranking scores balance taxonomy matches, freshness, supporting evidence, engagement, and tier boosts.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isPending || isRefetching}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {isPending || !localWeights ? (
          <div className="space-y-4">
            {WEIGHT_FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-2 w-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Failed to load partner weights</AlertTitle>
            <AlertDescription>{error?.message}</AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-6">
              {WEIGHT_FIELDS.map((field) => (
                <div key={field.key} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor={field.key}>{field.label}</Label>
                      <p className="text-xs text-muted-foreground">{field.description}</p>
                    </div>
                    <span className="text-sm tabular-nums">{formatWeight(localWeights[field.key])}</span>
                  </div>
                  <Slider
                    id={field.key}
                    min={0}
                    max={1}
                    step={0.01}
                    value={[localWeights[field.key]]}
                    onValueChange={handleSliderChange(field.key)}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="submit" disabled={!hasChanges || upsertWeights.isPending}>
                {upsertWeights.isPending ? "Saving..." : "Save weighting"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
