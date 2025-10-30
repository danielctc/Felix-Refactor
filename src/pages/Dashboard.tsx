import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { Plus, FileText, TrendingUp, Sparkles } from "lucide-react";

type RelatedPartner = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sponsored: boolean;
  tags: string[];
  score: number;
};

async function fetchRelatedPartners(): Promise<RelatedPartner[]> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return [];
  }

  const { data, error } = await supabase.rpc("related_partners", {
    _user_id: session.user.id,
    _limit: 5,
  });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export default function Dashboard() {
  const relatedPartnersQuery = useQuery({
    queryKey: ["related-partners"],
    queryFn: fetchRelatedPartners,
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome to your Universal Technology Report dashboard
            </p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Report
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                No reports created yet
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Events tracked this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Partners</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Active partners
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>Your recently generated technology reports</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No reports yet. Create your first report to get started.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recommended partners</CardTitle>
              <CardDescription>
                Ranked by your profile and our latest partner health metrics
              </CardDescription>
            </div>
            <Sparkles className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {relatedPartnersQuery.isLoading && (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            )}
            {relatedPartnersQuery.isError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                Unable to load partner recommendations right now.
              </div>
            )}
            {relatedPartnersQuery.isSuccess &&
              (relatedPartnersQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {relatedPartnersQuery.data.map((partner) => (
                    <div
                      key={partner.id}
                      className="rounded-md border bg-muted/20 p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold">
                              {partner.name}
                            </h3>
                            {partner.sponsored && (
                              <Badge variant="secondary">Sponsored</Badge>
                            )}
                          </div>
                          {partner.description && (
                            <p className="text-sm text-muted-foreground">
                              {partner.description}
                            </p>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Score: {partner.score.toFixed(2)}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {partner.tags.length > 0 ? (
                          partner.tags.map((tag) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No tags available
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-muted-foreground/40 p-6 text-center text-sm text-muted-foreground">
                  Add interests to your profile to see recommended partners here.
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
