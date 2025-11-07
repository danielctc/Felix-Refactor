import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Compass,
  GaugeCircle,
  Globe2,
  Layers3,
  LineChart,
  Share2,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
    "Canvas Lens helps us stand up comparison reports in under five minutes. The evidence trail means we can brief the board with confidence while keeping delivery teams aligned.",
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
            <Button onClick={handlePrimaryCta}>
              Launch Canvas
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="container mx-auto grid gap-12 px-4 pb-20 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="space-y-8">
            <Badge variant="secondary" className="w-fit">
              Powered by the Canvas analysis engine
            </Badge>
            <div className="space-y-6">
              <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Decision-ready cloud comparisons in under five minutes
              </h1>
              <p className="text-lg text-muted-foreground sm:text-xl">
                Canvas Lens blends your evidence with live sentiment, partner data, and Crayon’s design system to deliver reports that boards can act on.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={handlePrimaryCta}>
                Build a comparison
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={handleSecondaryCta}>
                Explore sample report
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {stats.map((stat) => (
                <Card key={stat.label} className="border-none bg-card/80 shadow-md">
                  <CardContent className="space-y-1 px-6 py-5">
                    <div className="text-3xl font-semibold tracking-tight text-primary">
                      {stat.value}
                    </div>
                    <p className="text-sm font-medium text-foreground/80">{stat.label}</p>
                    <p className="text-xs text-muted-foreground">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          <Card className="relative overflow-hidden border-primary/20 bg-card/70 shadow-xl">
            <CardHeader className="pb-2">
              <Badge variant="outline" className="w-fit text-xs uppercase tracking-wide text-primary">
                Live preview
              </Badge>
              <CardTitle className="mt-3 flex items-center gap-2 text-2xl">
                <GaugeCircle className="h-6 w-6 text-primary" />
                Comparison snapshot
              </CardTitle>
              <CardDescription>
                A glimpse at how Canvas Lens frames stakeholder-ready guidance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <HeroArtwork
                imageUrl={appSettings?.heroImageUrl}
                imageAlt={appSettings?.heroImageAlt}
                isLoading={settingsPending}
              />
              <div className="space-y-4 rounded-2xl border border-border bg-background/60 p-4">
                <div className="flex items-start gap-3">
                  <Layers3 className="mt-1 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Top actions</p>
                    <p className="text-sm text-muted-foreground">
                      Rationalise workloads to Vendor B for regulated data; retain Vendor A for GPU-intensive bursts.
                    </p>
                  </div>
                </div>
                <Separator className="bg-border/60" />
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-1 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Risk posture</p>
                    <p className="text-sm text-muted-foreground">
                      Vendor B meets UK residency and SOC 2; remediation required for Vendor A logging gaps.
                    </p>
                  </div>
                </div>
                <Separator className="bg-border/60" />
                <div className="flex items-start gap-3">
                  <LineChart className="mt-1 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Cost insight</p>
                    <p className="text-sm text-muted-foreground">
                      3-year TCO favours Vendor B by 14% assuming 65% reserved instances; migration effort medium.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="bg-muted/40 py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="secondary" className="mb-4">What’s inside</Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Everything leadership needs to progress the decision
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Built on Crayon’s design language so every report feels familiar, audited, and ready for executive review.
              </p>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {featureHighlights.map(({ title, description, detail, icon: Icon }) => (
                <Card key={title} className="flex h-full flex-col border-border/60 bg-background">
                  <CardHeader className="space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-xl">{title}</CardTitle>
                    <CardDescription className="text-sm text-muted-foreground">
                      {description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-0 text-sm text-foreground/70">
                    {detail}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-20">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <Badge variant="secondary" className="mb-4">How it works</Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Built for multi-disciplinary discovery teams
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                From the first question to the published report, Canvas keeps analysts, architects, and partner managers aligned.
              </p>
              <div className="mt-10 space-y-6">
                {workflowSteps.map(({ title, description, icon: Icon }) => (
                  <div
                    key={title}
                    className="flex gap-4 rounded-2xl border border-border/70 bg-background/80 p-5 shadow-sm"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                      <p className="text-sm text-muted-foreground">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <Card className="border-primary/20 bg-card/80">
              <CardHeader>
                <Badge variant="outline" className="w-fit text-xs uppercase tracking-wide text-primary">
                  Testimonial
                </Badge>
                <CardTitle className="mt-4 text-2xl text-foreground">
                  Trusted by UK technology leaders
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <blockquote className="text-lg font-medium text-foreground/90">
                  “{testimonial.quote}”
                </blockquote>
                <div>
                  <p className="text-sm font-semibold text-foreground">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </div>
                <Separator className="bg-border/60" />
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Verified sentiment sampling over the last 90 days.
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <GaugeCircle className="h-4 w-4 text-primary" />
                    KPI strip tracks prompt health, partner freshness, and cache performance.
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Layers3 className="h-4 w-4 text-primary" />
                    Partner governance baked in with tiering, sponsorship limits, and evidence scoring.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-16 text-center">
            <Badge className="bg-primary-foreground/15 text-primary-foreground">
              Ready to move faster?
            </Badge>
            <h2 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Get your next comparison live before the next steering committee
            </h2>
            <p className="max-w-2xl text-base text-primary-foreground/80">
              Launch Canvas, invite your team, and start publishing guidance-ready reports with evidence, sentiment, and partner recommendations built-in.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="lg" variant="secondary" onClick={handlePrimaryCta}>
                Launch Canvas now
              </Button>
              <Button size="lg" variant="outline" className="border-primary-foreground/40" onClick={handleAltCta}>
                View live dashboards
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background/90 py-6">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground md:flex-row">
          <p>
            © {new Date().getFullYear()} Compare the Cloud. Guidance only - Mistakes can be made please always check results.
          </p>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>Sign in</Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/settings")}>Settings</Button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
