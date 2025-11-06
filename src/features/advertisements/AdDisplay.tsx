import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Advertisement = Tables<"advertisements">;

type PlacementConfig = {
  width: number;
  height: number;
  className: string;
};

const PLACEMENT_CONFIGS: Record<string, PlacementConfig> = {
  "dashboard-hero": {
    width: 1200,
    height: 400,
    className: "w-full max-w-[1200px] h-[400px]",
  },
  "sidebar-large": {
    width: 300,
    height: 600,
    className: "w-[300px] h-[600px]",
  },
  "sidebar-medium": {
    width: 300,
    height: 250,
    className: "w-[300px] h-[250px]",
  },
  "banner-top": {
    width: 728,
    height: 90,
    className: "w-full max-w-[728px] h-[90px]",
  },
  "banner-bottom": {
    width: 728,
    height: 90,
    className: "w-full max-w-[728px] h-[90px]",
  },
};

interface AdDisplayProps {
  ad: Advertisement;
  onImpression?: (adId: string) => void;
}

export const AdDisplay = ({ ad, onImpression }: AdDisplayProps) => {
  const config = PLACEMENT_CONFIGS[ad.placement || "banner-top"];

  useEffect(() => {
    // Track impression
    if (onImpression && ad.id) {
      onImpression(ad.id);
    }
  }, [ad.id, onImpression]);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    
    // Track click
    try {
      const { error } = await supabase
        .from("advertisements")
        .update({ 
          clicks: (ad.clicks || 0) + 1,
          spend: ((ad.clicks || 0) + 1) * 0.5, // £0.50 per click
        })
        .eq("id", ad.id);

      if (error) {
        console.error("Failed to track ad click:", error);
      }
    } catch (error) {
      console.error("Error tracking click:", error);
    }
  };

  if (!ad.image_url || !ad.link_url) return null;

  return (
    <a
      href={ad.link_url}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative block overflow-hidden rounded-lg border bg-muted/30 transition-transform hover:scale-[1.02] ${config?.className || ""}`}
      onClick={handleClick}
    >
      <img
        src={ad.image_url}
        alt={ad.title}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      <div className="absolute bottom-2 right-2 rounded bg-black/50 px-2 py-1 text-xs text-white">
        Ad
      </div>
    </a>
  );
};
