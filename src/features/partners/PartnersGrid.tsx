import { useMemo, useState } from "react";
import { Building2, Globe2, Link2, ShieldCheck, Tag } from "lucide-react";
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

const formatList = (values?: string[] | null) => {
  if (!values || values.length === 0) return "—";
  return values.join(", ");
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
  const [statusFilter, setStatusFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");

  const metadata = useMemo(() => {
    const statuses = new Set<string>();
    const tiers = new Set<string>();

    data?.forEach((partner) => {
      if (partner.status) statuses.add(partner.status);
      if (partner.tier) tiers.add(partner.tier);
    });

    return {
      statuses: Array.from(statuses.values()).sort(),
      tiers: Array.from(tiers.values()).sort(),
      total: data?.length ?? 0,
      published: (data?.filter((partner) => partner.status === "published") ?? []).length,
    };
  }, [data]);

  const filteredPartners = useMemo(() => {
    return (data ?? []).filter((partner) => {
      const matchesSearch = searchTerm
        ? partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          partner.summary?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          partner.tech_tags?.some((tag) =>
            tag.toLowerCase().includes(searchTerm.toLowerCase()),
          )
        : true;

      const matchesStatus =
        statusFilter === "all" || partner.status === statusFilter;

      const matchesTier = tierFilter === "all" || partner.tier === tierFilter;

      return matchesSearch && matchesStatus && matchesTier;
    });
  }, [data, searchTerm, statusFilter, tierFilter]);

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
              Published
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{metadata.published}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Status filters
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {metadata.statuses.length === 0 ? (
              <span className="text-sm text-muted-foreground">No statuses tracked</span>
            ) : (
              metadata.statuses.map((status) => (
                <Badge key={status} variant="outline">
                  {status}
                </Badge>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tiers
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {metadata.tiers.length === 0 ? (
              <span className="text-sm text-muted-foreground">No tiers assigned</span>
            ) : (
              metadata.tiers.map((tier) => (
                <Badge key={tier} variant="outline">
                  {tier}
                </Badge>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-2 md:flex-row">
          <Input
            placeholder="Search partners by name, summary, or tag"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="md:max-w-xs"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="md:w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {metadata.statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="md:w-48">
              <SelectValue placeholder="Filter by tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tiers</SelectItem>
              {metadata.tiers.map((tier) => (
                <SelectItem key={tier} value={tier}>
                  {tier}
                </SelectItem>
              ))}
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
                  {partner.verified_level && (
                    <Badge variant="secondary" className="whitespace-nowrap">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      {partner.verified_level}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>{partner.tier ?? "Unassigned tier"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Globe2 className="h-4 w-4" />
                  <span>{formatList(partner.regions)}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Tag className="h-4 w-4" />
                  <span>{formatList(partner.tech_tags)}</span>
                </div>
                {partner.website && (
                  <a
                    className="flex items-center gap-2 text-primary hover:underline"
                    href={partner.website.startsWith("http") ? partner.website : `https://${partner.website}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Link2 className="h-4 w-4" />
                    Visit website
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
