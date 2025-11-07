import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { SocialIntelligencePanel } from "@/features/reports/SocialIntelligencePanel";
import { useSocialIntelligence } from "@/features/reports/hooks/useSocialIntelligence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SocialIntelligenceDemo() {
  const [searchTerm, setSearchTerm] = useState("React");
  const [activeSubject, setActiveSubject] = useState("React");

  const { data, isLoading } = useSocialIntelligence(activeSubject);

  const handleSearch = () => {
    if (searchTerm.trim()) {
      setActiveSubject(searchTerm.trim());
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Phase 3: Social Intelligence Layer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              View community sentiment and activity metrics gathered via AI-powered research tools.
            </p>
            
            <div className="flex gap-2">
              <Input
                placeholder="Enter technology or product name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={isLoading}>
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Loading social intelligence data...
            </CardContent>
          </Card>
        ) : (
          <SocialIntelligencePanel
            subject={activeSubject}
            sentimentData={data?.sentimentData}
            communityData={data?.communityData}
          />
        )}

        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-sm font-medium">How it Works</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Social Sentiment:</strong> Perplexity AI analyzes Reddit, Twitter, and forum discussions
              to extract community opinions and sentiment trends.
            </p>
            <p>
              <strong>Community Activity:</strong> AI-powered research gathers GitHub statistics,
              npm download counts, and adoption metrics without requiring direct API access.
            </p>
            <p className="text-xs pt-2 border-t">
              💡 This data is automatically enriched when generating reports with "Social Intelligence" enabled.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
