import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  EyeOff,
  Sparkles,
  Tag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { usePartners } from "./hooks";

const EMPTY_STATE_MESSAGE = "No partners match the current filters.";

const formatLastActive = (value?: string | null) => {
  if (!value) {
    return "No recent activity recorded";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return `Last active ${value}`;
  }

  return `Last active ${parsed.toLocaleDateString()}`;
};

const getInitials = (name: string) => {
  const trimmed = name.trim();
  if (!trimmed) return "P";
  const parts = trimmed.split(/\s+/);
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  const result = initials.join("");
  return result || trimmed[0].toUpperCase();
};

export const PartnersGrid = () => {
  const { data, isLoading, isError, error, refetch, isRefetching } = usePartners();
  const [searchTerm, setSearchTerm] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [sponsorshipFilter, setSponsorshipFilter] = useState("all");

  const metadata = useMemo(() => {
    const total = data?.length ?? 0;
    let visible = 0;
    let sponsored = 0;
    let manualReview = 0;

    data?.forEach((partner) => {
      if (!partner.hidden) {
        visible += 1;
      }
      if (partner.sponsored) {
        sponsored += 1;
      }
      if (partner.manual_veto_required) {
        manualReview += 1;
      }
    });

    return {
      total,
      visible,
      hidden: total - visible,
      sponsored,
      manualReview,
    };
  }, [data]);

  const filteredPartners = useMemo(() => {
    return (data ?? []).filter((partner) => {
      const matchesSearch = searchTerm
        ? partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          partner.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          partner.tags?.some((tag) =>
            tag.toLowerCase().includes(searchTerm.toLowerCase()),
          )
        : true;

      const matchesVisibility =
        visibilityFilter === "all" ||
        (visibilityFilter === "visible" && !partner.hidden) ||
        (visibilityFilter === "hidden" && partner.hidden);

      const matchesSponsorship =
        sponsorshipFilter === "all" ||
        (sponsorshipFilter === "sponsored" && partner.sponsored) ||
        (sponsorshipFilter === "organic" && !partner.sponsored);

      return matchesSearch && matchesVisibility && matchesSponsorship;
    });
  }, [data, searchTerm, visibilityFilter, sponsorshipFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total partners
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{metadata.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Visible partners
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{metadata.visible}</div>
            <p className="text-xs text-muted-foreground">
              Hidden: {metadata.hidden}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sponsored partners
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{metadata.sponsored}</div>
            <p className="text-xs text-muted-foreground">
              Organic: {metadata.total - metadata.sponsored}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Manual review queue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{metadata.manualReview}</div>
            <p className="text-xs text-muted-foreground">
              Partners requiring human approval
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-2 md:flex-row">
          <Input
            placeholder="Search partners by name, description, or tag"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="md:max-w-xs"
          />
          <Select value={visibilityFilter} onValueChange={setVisibilityFilter}>
            <SelectTrigger className="md:w-48">
              <SelectValue placeholder="Filter by visibility" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All visibility states</SelectItem>
              <SelectItem value="visible">Visible</SelectItem>
              <SelectItem value="hidden">Hidden</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sponsorshipFilter} onValueChange={setSponsorshipFilter}>
            <SelectTrigger className="md:w-48">
              <SelectValue placeholder="Filter by sponsorship" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sponsorships</SelectItem>
              <SelectItem value="sponsored">Sponsored</SelectItem>
              <SelectItem value="organic">Organic</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="h-48 animate-pulse border-dashed" />
          ))}
        </div>
      ) : isError ? (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="py-6 text-sm text-destructive">
            Failed to load partners: {error.message}
          </CardContent>
        </Card>
      ) : filteredPartners.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {EMPTY_STATE_MESSAGE}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredPartners.map((partner) => (
            <Card key={partner.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-1 items-start gap-3">
                    <Avatar className="mt-1 h-12 w-12 border bg-background">
                      <AvatarImage
                        src={partner.logo_url ?? undefined}
                        alt={partner.logo_url ? `${partner.name} logo` : undefined}
                        loading="lazy"
                      />
                      <AvatarFallback>{getInitials(partner.name)}</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <CardTitle className="text-xl font-semibold">
                        {partner.name}
                      </CardTitle>
                      {partner.summary && (
                        <p className="text-sm text-muted-foreground">
                          {partner.summary}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {partner.sponsored && (
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        Sponsored
                      </Badge>
                    )}
                    {partner.hidden && (
                      <Badge variant="outline" className="flex items-center gap-1">
                        <EyeOff className="h-3 w-3" />
                        Hidden
                      </Badge>
                    )}
                    {partner.manual_veto_required && (
                      <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Manual review
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CalendarClock className="h-4 w-4" />
                  <span>{formatLastActive(partner.last_active_at)}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Activity className="h-4 w-4" />
                  <span>
                    Engagement score: {Number(partner.engagement_score ?? 0).toFixed(2)}
                  </span>
                </div>
                {partner.hidden_reason && (
                  <div className="rounded-md border border-dashed border-muted p-3 text-muted-foreground">
                    Hidden reason: {partner.hidden_reason}
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Tag className="h-4 w-4" />
                    <span>Tags</span>
                  </div>
                  {partner.tags?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {partner.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No tags assigned</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
