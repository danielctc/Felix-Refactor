import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePartners } from "./hooks";

export function PartnersSearch() {
  const { data: partners, isPending, isError } = usePartners();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sponsorshipFilter, setSponsorshipFilter] = useState<string>("all");

  const categories = useMemo(() => {
    if (!partners) return [];
    const uniqueCategories = new Set(
      partners.map(p => p.category).filter(Boolean)
    );
    return Array.from(uniqueCategories).sort();
  }, [partners]);

  const filteredPartners = useMemo(() => {
    if (!partners) return [];

    return partners.filter(partner => {
      // Filter by visibility
      if (partner.hidden) return false;

      // Search filter
      const matchesSearch = 
        !searchTerm ||
        partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        partner.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        partner.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

      // Category filter
      const matchesCategory = 
        categoryFilter === "all" || 
        partner.category === categoryFilter;

      // Sponsorship filter
      const matchesSponsorship =
        sponsorshipFilter === "all" ||
        (sponsorshipFilter === "sponsored" && partner.sponsored) ||
        (sponsorshipFilter === "regular" && !partner.sponsored);

      return matchesSearch && matchesCategory && matchesSponsorship;
    });
  }, [partners, searchTerm, categoryFilter, sponsorshipFilter]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(word => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (isPending) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Failed to load partners. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Search Partners</CardTitle>
          <CardDescription>
            Find technology partners and service providers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, description, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sponsorship</label>
              <Select value={sponsorshipFilter} onValueChange={setSponsorshipFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All partners</SelectItem>
                  <SelectItem value="sponsored">Sponsored</SelectItem>
                  <SelectItem value="regular">Regular</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Showing {filteredPartners.length} of {partners?.length || 0} partners
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {filteredPartners.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No partners found matching your criteria
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPartners.map(partner => (
            <Card key={partner.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={partner.logo_url || undefined} alt={partner.name} />
                    <AvatarFallback>{getInitials(partner.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">
                      {partner.name}
                    </CardTitle>
                    {partner.category && (
                      <p className="text-sm text-muted-foreground">
                        {partner.category}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {partner.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {partner.description}
                  </p>
                )}

                <div className="space-y-2">
                  {partner.sponsored && (
                    <Badge variant="default">Sponsored</Badge>
                  )}
                  
                  {partner.tags && partner.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {partner.tags.slice(0, 3).map(tag => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {partner.tags.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{partner.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                {partner.website_url && (
                  <a
                    href={partner.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline inline-flex items-center"
                  >
                    Visit website →
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
