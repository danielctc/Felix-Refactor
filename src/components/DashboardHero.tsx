import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { VideoGuideModal } from "@/components/VideoGuideModal";
import { useAppSettings } from "@/components/useAppSettings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { cn, capitalizeName } from "@/lib/utils";

interface DashboardHeroProps {
  className?: string;
}

export const DashboardHero = ({ className }: DashboardHeroProps) => {
  const { data: appSettings } = useAppSettings();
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

  const videoGuideUrl = appSettings?.videoGuideUrl ?? undefined;

  return (
    <section
      className={cn(
        "flex h-full flex-col justify-between gap-8 rounded-3xl border bg-card/90 p-8 shadow-sm",
        className,
      )}
    >
      <div className="space-y-4">
        <Badge 
          variant="outline" 
          className="border-2 border-transparent bg-clip-padding text-primary [background-clip:padding-box,border-box] [background-origin:padding-box,border-box] [background-image:linear-gradient(hsl(var(--card)),hsl(var(--card))),var(--gradient-hero)]"
        >
          Analyst workspace
        </Badge>
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {displayName ? `Welcome back, ${displayName}` : "Build universal technology reports in minutes"}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Felix assembles the guardrails our Compare the Cloud analysts rely on. Launch comparison, vendor, technology,
            or practice reports with structured prompts, sources, and weighting ready to tailor for your client.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Analyst ready</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Share decision-ready packs with weighting, evidence, and narrative in a few clicks.
            </p>
          </div>
          <div className="rounded-2xl border border-secondary/40 bg-secondary/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-foreground">Guardrails</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Built-in sourcing guardrails keep partner contributions and sentiment balanced.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button size="lg" className="shadow-sm" asChild>
          <Link to="/reports/templates">Browse Templates</Link>
        </Button>
        <Button size="lg" variant="outline" onClick={() => setShowVideoGuide(true)}>
          Watch Guide
        </Button>
      </div>

      <VideoGuideModal open={showVideoGuide} onOpenChange={setShowVideoGuide} videoUrl={videoGuideUrl} />
    </section>
  );
};
