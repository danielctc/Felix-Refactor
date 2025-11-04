import { useState } from "react";
import { Award, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface FeaturedToggleProps {
  reportSlug: string;
  currentFeaturedType: string | null;
  onUpdate?: () => void;
}

export function FeaturedToggle({ reportSlug, currentFeaturedType, onUpdate }: FeaturedToggleProps) {
  const [isLoading, setIsLoading] = useState(false);

  const updateFeaturedType = async (featuredType: string | null) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("dashboard")
        .update({ featured_type: featuredType })
        .eq("slug", reportSlug);

      if (error) throw error;

      toast({
        title: "Featured status updated",
        description: featuredType 
          ? `Report marked as ${featuredType.replace('_', ' ')}`
          : "Featured status removed",
      });

      onUpdate?.();
    } catch (error) {
      toast({
        title: "Failed to update",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isLoading}>
          {currentFeaturedType === "analyst_pick" && <Award className="mr-2 h-4 w-4" />}
          {currentFeaturedType === "community_pick" && <Users className="mr-2 h-4 w-4" />}
          {currentFeaturedType ? currentFeaturedType.replace('_', ' ') : "Set Featured"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => updateFeaturedType("analyst_pick")}>
          <Award className="mr-2 h-4 w-4" />
          Analyst Pick
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => updateFeaturedType("community_pick")}>
          <Users className="mr-2 h-4 w-4" />
          Community Pick
        </DropdownMenuItem>
        {currentFeaturedType && (
          <DropdownMenuItem onClick={() => updateFeaturedType(null)}>
            <X className="mr-2 h-4 w-4" />
            Remove Featured
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
