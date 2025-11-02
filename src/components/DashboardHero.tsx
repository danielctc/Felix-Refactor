import { HeroArtwork } from "@/components/HeroArtwork";
import { useAppSettings } from "@/components/useAppSettings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const DashboardHero = () => {
  const { data: appSettings, isPending } = useAppSettings();

  const loginUrl = appSettings?.loginUrl ?? "/auth";
  const heroImageUrl = appSettings?.heroImageUrl ?? undefined;
  const heroImageAlt = appSettings?.heroImageAlt ?? undefined;

  return (
    <section className="grid gap-8 rounded-3xl border bg-card p-8 shadow-sm lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <div className="space-y-6">
        <div className="space-y-3">
          <Badge variant="outline" className="border-primary/40 text-primary">
            Analyst workspace
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Build universal technology reports in minutes
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Canvas Lens assembles the guardrails our Compare the Cloud analysts rely on. Launch comparison, vendor, technology,
            or practice reports with structured prompts, sources, and weighting ready to tailor for your client.
          </p>
        </div>

        <div className="space-y-3">
          <Button asChild size="lg" className="shadow-sm">
            <a href={loginUrl}>Sign in to start building</a>
          </Button>
          <p className="text-sm text-muted-foreground">
            Email verification is delivered via Resend after registration so you can save, export, and share builds securely.
          </p>
        </div>
      </div>

      <HeroArtwork imageUrl={heroImageUrl} imageAlt={heroImageAlt} isLoading={isPending} />
    </section>
  );
};
