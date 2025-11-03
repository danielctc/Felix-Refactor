import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { deriveActionHref, getPartnerTags, isDomainVerified } from "../partners";
import type { PartnerListProps } from "../types";

export function PartnersCard({ partners, summary }: PartnerListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Strategic Partners</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary && <p className="text-sm text-muted-foreground">{summary}</p>}
        <Separator />
        {partners.length === 0 ? (
          <p className="text-sm text-muted-foreground">No eligible partner data available.</p>
        ) : (
          <div className="space-y-4">
            {partners.map((partner) => {
              const profileHref = deriveActionHref(partner, "profile");
              const clinicHref = deriveActionHref(partner, "clinic");
              const partnerTags = getPartnerTags(partner);
              const domainVerified = isDomainVerified(partner);

              return (
                <Card key={partner.name} className="border">
                  <CardHeader className="space-y-3 pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-semibold leading-tight">{partner.name}</p>
                        {partner.category && <p className="text-xs text-muted-foreground">{partner.category}</p>}
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {partner.offering && <Badge variant="outline">{partner.offering}</Badge>}
                        {partner.tier && (
                          <Badge variant="secondary" className="uppercase">
                            {partner.tier}
                          </Badge>
                        )}
                        {partner.sponsored && <Badge variant="default">Sponsored</Badge>}
                        {domainVerified && <Badge variant="outline">Domain verified</Badge>}
                      </div>
                    </div>
                    {partner.summary && <p className="text-sm text-muted-foreground">{partner.summary}</p>}
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0 text-sm">
                    {partner.impact && <p className="text-muted-foreground">{partner.impact}</p>}
                    {partnerTags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {partnerTags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                  {(profileHref || clinicHref) && (
                    <CardFooter className="flex flex-wrap gap-2 pt-0">
                      {profileHref && (
                        <Button asChild variant="outline" size="sm">
                          <a href={profileHref} target="_blank" rel="noreferrer">
                            View profile
                          </a>
                        </Button>
                      )}
                      {clinicHref && (
                        <Button asChild size="sm">
                          <a href={clinicHref} target="_blank" rel="noreferrer">
                            Book clinic
                          </a>
                        </Button>
                      )}
                    </CardFooter>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
