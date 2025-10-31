import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search as SearchIcon } from "lucide-react";

const recentSearches = [
  "Observability vendors with UK data residency",
  "Partner activity for cloud security partners",
  "Compare SaaS onboarding experience",
];

const quickFilters = ["Reports", "Dashboards", "Partners", "Signals"];

const Searches = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Searches</h1>
            <p className="text-muted-foreground">
              Explore saved discovery journeys and run new intelligence lookups across the Canvas graph.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Start a new search</CardTitle>
            <CardDescription>Use natural language prompts or keywords to refine the scope.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row">
            <Input
              placeholder="e.g. Compare UK telco partners by satisfaction score"
              className="sm:flex-1"
            />
            <Button className="w-full sm:w-auto">
              <SearchIcon className="mr-2 h-4 w-4" />
              Search Canvas
            </Button>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2">
            {quickFilters.map((filter) => (
              <Badge key={filter} variant="secondary" className="cursor-pointer">
                {filter}
              </Badge>
            ))}
          </CardFooter>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          {recentSearches.map((query) => (
            <Card key={query}>
              <CardHeader>
                <CardTitle className="text-lg">{query}</CardTitle>
                <CardDescription>Last run 2 days ago • Shared with your workspace</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  View insight summaries, related partners, and recommended dashboards linked to this search.
                </p>
              </CardContent>
              <CardFooter>
                <Button variant="outline" className="w-full">
                  Open search
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Searches;
