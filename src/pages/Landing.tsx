import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { Compass, Globe2, LineChart, Share2, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroArtwork } from "@/components/HeroArtwork";
import { useAppSettings } from "@/components/useAppSettings";
import ctcLogo from "@/assets/ctc-logo.png";

const heroStats = [
  {
    label: "Comparisons delivered",
    value: "4,200+",
    description: "Across UK enterprise cloud transformations in the last 12 months.",
  },
  {
    label: "Average build time",
    value: "<5 minutes",
    description: "From prompt to shareable Canvas dashboard backed by our analysis engine.",
  },
  {
    label: "Decision confidence",
    value: "95%",
    description: "Leaders rated outputs as guidance-ready for board conversations.",
  },
] as const;

interface FeatureHighlight {
  title: string;
  description: string;
  detail: string;
  icon: LucideIcon;
}

const featureHighlights: FeatureHighlight[] = [
  {
    title: "Guided comparisons",
    description:
      "Blend owned evidence, Reddit sentiment, and partner telemetry to surface balanced recommendations for any report type.",
    detail: "Comparison, Vendor, Technology, and Practice flows tailored for UK buyers.",
    icon: Sparkles,
  },
  {
    title: "Governed partner network",
    description:
      "Automatically surface the best partners with tier, freshness, and evidence scoring — with safeguards for sponsored slots.",
    detail: "Max two sponsored placements, auto-hide stale profiles, and manual veto queues out-of-the-box.",
    icon: ShieldCheck,
  },
  {
    title: "Cost and risk intelligence",
    description:
      "Expose the metrics that matter: £ per seat, £ per 1k requests, protected Gbps, migration banding, and licence predictability.",
    detail: "Each report captures assumptions, unknowns, and remediation actions so nothing is left ambiguous.",
    icon: LineChart,
  },
  {
    title: "Multi-channel delivery",
    description:
      "Canvas view, signed PDF export, and scheduled Resend emails keep leadership and delivery teams aligned effortlessly.",
    detail: "Cache reports for 30 days with p95 < 1.5s and refresh when a major update lands.",
    icon: Globe2,
  },
];

interface WorkflowStep {
  title: string;
  description: string;
  icon: LucideIcon;
}

const workflowSteps: WorkflowStep[] = [
  {
    title: "Frame the decision",
    description:
      "Pick a comparison focus, lock the UK scope, and add weighting for cost, sentiment, and capability in seconds.",
    icon: Compass,
  },
  {
    title: "Review the build",
    description:
      "The analysis engine assembles evidence, sentiment, and partner matches. Tweak prompts or override cost inputs before publishing.",
    icon: Timer,
  },
  {
    title: "Share and iterate",
    description:
      "Export to PDF, trigger the email summary, or collaborate live in Canvas with stakeholders and partners.",
    icon: Share2,
  },
];

const testimonial = {
  quote:
    "Felix helps us stand up comparison reports in under five minutes. The evidence trail means we can brief the board with confidence while keeping delivery teams aligned.",
  name: "Amelia Cooper",
  role: "Interim CIO, UK Retail Group",
};

const Landing = () => {
  const navigate = useNavigate();
  const [authLoading, setAuthLoading] = useState(true);
  const { data: appSettings, isPending: settingsPending } = useAppSettings();

  const loginUrl = appSettings?.loginUrl ?? "/auth";

  useEffect(() => {
    let isMounted = true;
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      // Only redirect if we're actually on the landing page root path
      // Don't interfere with navigation to other routes
      if (session && window.location.pathname === "/") {
        navigate("/home");
      } else {
        setAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleNavigate = (target: string) => {
    if (target.startsWith("http")) {
      window.location.href = target;
    } else {
      navigate(target);
    }
  };

  const handlePrimaryCta = () => handleNavigate(loginUrl);
  const handleSecondaryCta = () => navigate("/reports");
  const handleAltCta = () => navigate("/dashboards");

  const isPageLoading = authLoading || settingsPending;

  const stats = useMemo(() => heroStats, []);
  const heroImageUrl = appSettings?.heroImageUrl ?? undefined;
  const heroImageAlt = appSettings?.heroImageAlt ?? undefined;
  const heroVideoUrl = appSettings?.heroVideoUrl ?? undefined;
  const secondaryImageUrl =
    appSettings?.landingSecondaryImageUrl ?? appSettings?.heroImageUrl ?? undefined;
  const secondaryImageAlt =
    appSettings?.landingSecondaryImageAlt ??
      appSettings?.heroImageAlt ??
      "Felix tile artwork";

  if (isPageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg font-medium text-muted-foreground">Preparing Canvas…</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/40">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img src={ctcLogo} alt="Compare the Cloud" className="h-10" />
            <span className="hidden text-sm font-medium text-muted-foreground sm:inline">
              Guidance only - Mistakes can be made please always check results.
            </span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={handlePrimaryCta}>
              Sign in
            </Button>
            <Button variant="hero" onClick={handlePrimaryCta}>
              Get started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 pt-12">
        <section className="container mx-auto px-4">
          <div className="grid auto-rows-[minmax(240px,auto)] gap-6 md:grid-cols-6 lg:grid-cols-12">
            <article className="order-1 flex flex-col justify-between rounded-3xl border bg-background/90 p-8 shadow-xl md:col-span-6 lg:col-span-7 lg:row-span-2">
              <div className="space-y-5">
                <Badge variant="outline-hero" className="w-fit">
                  Compare the Cloud Labs
                </Badge>
                <div className="space-y-4">
                  <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                    Build <span className="highlight-hero">decision-ready</span> comparisons in under five minutes
                  </h1>
                  <p className="max-w-2xl text-lg text-muted-foreground">
                    Felix blends your owned evidence with Reddit sentiment and Compare the Cloud analyst data to create rapid, repeatable buyer guidance.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button size="lg" variant="hero" onClick={handlePrimaryCta}>
                  Get started
                </Button>
                <Button size="lg" variant="outline-hero" onClick={handleSecondaryCta}>
                  Browse reports
                </Button>
                <Button variant="underline-hero" onClick={handleAltCta}>
                  View dashboards
                </Button>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl p-[1px]"
                    style={{
                      background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))',
                    }}
                  >
                    <div className="rounded-2xl bg-background/80 p-4 shadow-inner">
                      <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                      <p className="mt-2 text-2xl font-semibold text-foreground">{stat.value}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{stat.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <div className="order-2 md:col-span-6 lg:col-span-5 lg:row-span-2">
              <div className="relative h-full">
                <HeroArtwork
                  imageUrl={heroImageUrl}
                  videoUrl={heroVideoUrl}
                  imageAlt={heroImageAlt}
                  isLoading={settingsPending}
                  size="fill"
                  className="h-full shadow-xl"
                />
                <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 max-w-sm rounded-2xl bg-background/80 px-4 py-3 text-sm text-foreground shadow-lg">
                  <p className="font-semibold">See Felix in action</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Watch real builds guided by Compare the Cloud analysts.
                  </p>
                </div>
              </div>
            </div>

            <section className="order-3 rounded-3xl border bg-background/90 p-6 shadow-md md:col-span-6 lg:col-span-5">
              <Badge variant="outline-hero">
                Why analysts rely on Felix
              </Badge>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">
                Guardrail every report with sentiment, telemetry, and partner alignment
              </h2>
              <p className="mt-2 text-base text-muted-foreground">
                Blend public sentiment, analyst evidence, and your own inputs. Felix keeps partner slots governed and prompts structured so every build is consistent.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <svg width="0" height="0" style={{ position: 'absolute' }}>
                  <defs>
                    <linearGradient id="icon-gradient-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="hsl(45 100% 50%)" />
                      <stop offset="100%" stopColor="hsl(25 100% 50%)" />
                    </linearGradient>
                  </defs>
                </svg>
                {featureHighlights.map((feature) => (
                  <div
                    key={feature.title}
                    className="flex flex-col gap-3 rounded-2xl border border-border/50 bg-background/80 p-4"
                  >
                    <feature.icon className="h-6 w-6" style={{ stroke: 'url(#icon-gradient-stroke)' }} />
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                    <p className="text-xs text-muted-foreground/80">{feature.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="order-4 rounded-3xl border bg-background/90 p-6 shadow-md md:col-span-6 lg:col-span-4">
              <Badge variant="outline-hero">
                How it works
              </Badge>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">Three steps to analyst-ready guidance</h2>
              <svg width="0" height="0" style={{ position: 'absolute' }}>
                <defs>
                  <linearGradient id="icon-gradient-steps" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="hsl(45 100% 50%)" />
                    <stop offset="100%" stopColor="hsl(25 100% 50%)" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="mt-6 space-y-5">
                {workflowSteps.map((step, index) => (
                  <div key={step.title} className="flex gap-4">
                    <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-yellow-500/10 to-orange-500/10">
                      <step.icon className="h-5 w-5" style={{ stroke: 'url(#icon-gradient-steps)' }} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Step {index + 1}
                      </p>
                      <h3 className="text-lg font-semibold">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="order-5 md:col-span-6 lg:col-span-3">
              <div className="relative h-full">
                <HeroArtwork
                  imageUrl={secondaryImageUrl}
                  imageAlt={secondaryImageAlt}
                  isLoading={settingsPending}
                  size="portrait"
                  className="h-full shadow-xl"
                />
                <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 flex flex-col gap-1 rounded-2xl bg-background/85 px-4 py-3 text-xs text-muted-foreground">
                  <span className="text-sm font-semibold text-foreground">Analyst evidence hub</span>
                  <span>
                    Surface scored partner contributions, telemetry, and sentiment without leaving Felix.
                  </span>
                </div>
              </div>
            </div>

            <section className="order-6 flex flex-col justify-between rounded-3xl border bg-background/95 p-8 shadow-lg md:col-span-6 lg:col-span-7">
              <div className="space-y-4">
                <Badge variant="outline-hero">
                  Outcomes
                </Badge>
                <h2 className="text-3xl font-semibold tracking-tight">What customers are saying</h2>
                <p className="text-base text-muted-foreground">
                  Felix helps decision makers get to aligned guidance faster without sacrificing the governance Compare the Cloud demands.
                </p>
              </div>
              <blockquote className="mt-6 space-y-4 rounded-3xl border border-primary/30 bg-primary/5 p-6 text-lg text-foreground">
                <p className="italic">“{testimonial.quote}”</p>
                <footer>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </footer>
              </blockquote>
            </section>

            <section className="order-7 flex flex-col justify-between rounded-3xl border bg-background/90 p-6 shadow-md md:col-span-6 lg:col-span-5">
              <div className="space-y-3">
                <Badge variant="outline-hero">
                  Ready to explore?
                </Badge>
                <h2 className="text-2xl font-semibold">Get started today</h2>
                <p className="text-sm text-muted-foreground">
                  Sign in with your Compare the Cloud credentials to start building governed reports.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <Button size="lg" variant="hero" onClick={handlePrimaryCta}>
                  Sign in
                </Button>
                <Button size="lg" variant="outline-hero" onClick={handleSecondaryCta}>
                  Explore reports
                </Button>
                <Button variant="underline-hero" onClick={handleAltCta}>
                  View dashboards
                </Button>
              </div>
            </section>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background/80 py-6">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Compare the Cloud. All rights reserved.</span>
          <div className="flex gap-4">
            <Button variant="link" className="text-primary" onClick={() => handleNavigate("/privacy")}>
              Privacy
            </Button>
            <Button variant="link" className="text-primary" onClick={() => handleNavigate("/terms")}>
              Terms
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
