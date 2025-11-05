import { useMemo, useState } from "react";

import { HeroArtwork } from "@/components/HeroArtwork";
import { VideoGuideModal } from "@/components/VideoGuideModal";
import { useAppSettings } from "@/components/useAppSettings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { capitalizeName } from "@/lib/utils";

export const DashboardHero = () => {
  const { data: appSettings, isPending } = useAppSettings();
  const { session } = useDashboardAuth();
  const [showVideoGuide, setShowVideoGuide] = useState(false);

  const displayName = useMemo(() => {
    const metadata = session?.user?.user_metadata as { first_name?: string; last_name?: string } | undefined;
    const firstName = capitalizeName(metadata?.first_name?.toString());
    const lastName = capitalizeName(metadata?.last_name?.toString());

    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }

    if (firstName) {
      return firstName;
    }

    return session?.user?.email ?? null;
  }, [session]);

  const heroImageUrl = appSettings?.heroImageUrl ?? undefined;
  const heroImageAlt = appSettings?.heroImageAlt ?? undefined;
  const heroVideoUrl = appSettings?.heroVideoUrl ?? undefined;
  const videoGuideUrl = appSettings?.videoGuideUrl ?? undefined;

  return (
    <section className="grid gap-8 rounded-3xl border bg-card p-8 shadow-sm lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <div className="space-y-6">
        <div className="space-y-3">
          <Badge variant="outline" className="border-primary/40 text-primary">
            Analyst workspace
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {displayName ? `Welcome back, ${displayName}` : "Build universal technology reports in minutes"}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Canvas Lens assembles the guardrails our Compare the Cloud analysts rely on. Launch comparison, vendor, technology,
            or practice reports with structured prompts, sources, and weighting ready to tailor for your client.
          </p>
        </div>

        <div className="space-y-3">
          <Button size="lg" className="shadow-sm" onClick={() => setShowVideoGuide(true)}>
            Watch video guide
          </Button>
          <p className="text-sm text-muted-foreground">
            Learn how to build comparison, vendor, technology, and practice reports with structured prompts and weighting.
          </p>
        </div>
      </div>

      <HeroArtwork 
        imageUrl={heroImageUrl} 
        videoUrl={heroVideoUrl}
        imageAlt={heroImageAlt} 
        isLoading={isPending} 
      />
      
      <VideoGuideModal 
        open={showVideoGuide} 
        onOpenChange={setShowVideoGuide}
        videoUrl={videoGuideUrl}
      />
    </section>
  );
};
