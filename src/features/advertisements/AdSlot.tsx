import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { AdDisplay } from "./AdDisplay";

type Advertisement = Tables<"advertisements">;

interface AdSlotProps {
  placement: string;
  className?: string;
}

export const AdSlot = ({ placement, className }: AdSlotProps) => {
  const [ad, setAd] = useState<Advertisement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAd = async () => {
      try {
        const now = new Date().toISOString();
        
        const { data, error } = await supabase
          .from("advertisements")
          .select("*")
          .eq("placement", placement)
          .eq("status", "active")
          .eq("is_active", true)
          .or(`starts_at.is.null,starts_at.lte.${now}`)
          .or(`ends_at.is.null,ends_at.gte.${now}`)
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error("Failed to fetch ad:", error);
          setAd(null);
        } else {
          setAd(data);
        }
      } catch (error) {
        console.error("Error fetching ad:", error);
        setAd(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAd();
  }, [placement]);

  const handleImpression = async (adId: string) => {
    try {
      const { error } = await supabase
        .from("advertisements")
        .update({ 
          impressions: (ad?.impressions || 0) + 1,
        })
        .eq("id", adId);

      if (error) {
        console.error("Failed to track impression:", error);
      }
    } catch (error) {
      console.error("Error tracking impression:", error);
    }
  };

  if (loading) {
    return null;
  }

  if (!ad) {
    return null;
  }

  return (
    <div className={className}>
      <AdDisplay ad={ad} onImpression={handleImpression} />
    </div>
  );
};
