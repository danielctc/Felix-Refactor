import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { Compass, Globe2, LineChart, Share2, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroArtwork } from "@/components/HeroArtwork";
import { useAppSettings } from "@/components/useAppSettings";
import ctcLogo from "@/assets/ctc-logo.png";
import "@/styles/landing.css";

const heroStats = [
  {
    label: "Comparisons delivered",
    value: "4,200+",
    description: "Across UK enterprise cloud transformations in the last 12 months."
  },
  {
    label: "Average build time",
    value: "<5 minutes",
    description: "From prompt to shareable Canvas dashboard backed by our analysis engine."
  },
  {
    label: "Decision confidence",
    value: "95%",
    description: "Leaders rated outputs as guidance-ready for board conversations."
  }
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
    description: "Blend owned evidence, Reddit sentiment, and partner telemetry to surface balanced recommendations for any report type.",
    detail: "Comparison, Vendor, Technology, and Practice flows tailored for UK buyers.",
    icon: Sparkles
  },
  {
    title: "Governed partner network",
    description: "Automatically surface the best partners with tier, freshness, and evidence scoring — with safeguards for sponsored slots.",
    detail: "Max two sponsored placements, auto-hide stale profiles, and manual veto queues out-of-the-box.",
    icon: ShieldCheck
  },
  {
    title: "Cost and risk intelligence",
    description: "Expose the metrics that matter: £ per seat, £ per 1k requests, protected Gbps, migration banding, and licence predictability.",
    detail: "Each report captures assumptions, unknowns, and remediation actions so nothing is left ambiguous.",
    icon: LineChart
  },
  {
    title: "Multi-channel delivery",
    description: "Canvas view, signed PDF export, and scheduled Resend emails keep leadership and delivery teams aligned effortlessly.",
    detail: "Cache reports for 30 days with p95 < 1.5s and refresh when a major update lands.",
    icon: Globe2
  }
];

interface WorkflowStep {
  title: string;
  description: string;
  icon: LucideIcon;
}

const workflowSteps: WorkflowStep[] = [
  {
    title: "Frame the decision",
    description: "Pick a comparison focus, lock the UK scope, and add weighting for cost, sentiment, and capability in seconds.",
    icon: Compass
  },
  {
    title: "Review the build",
    description: "The analysis engine assembles evidence, sentiment, and partner matches. Tweak prompts or override cost inputs before publishing.",
    icon: Timer
  },
  {
    title: "Share and iterate",
    description: "Export to PDF, trigger the email summary, or collaborate live in Canvas with stakeholders and partners.",
    icon: Share2
  }
];

const testimonial = {
  quote: "Felix helps us stand up comparison reports in under five minutes. The evidence trail means we can brief the board with confidence while keeping delivery teams aligned.",
  name: "Amelia Cooper",
  role: "Interim CIO, UK Retail Group"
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
      if (session && window.location.pathname === "/") {
        navigate("/my-reports");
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

  const isPageLoading = authLoading || settingsPending;
  const heroImageUrl = appSettings?.heroImageUrl ?? undefined;
  const heroImageAlt = appSettings?.heroImageAlt ?? undefined;
  const heroVideoUrl = appSettings?.heroVideoUrl ?? undefined;
  const secondaryImageUrl = appSettings?.landingSecondaryImageUrl ?? appSettings?.heroImageUrl ?? undefined;
  const secondaryImageAlt = appSettings?.landingSecondaryImageAlt ?? appSettings?.heroImageAlt ?? "Felix tile artwork";

  if (isPageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-lg font-medium text-gray-600">Preparing Canvas…</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col gradient-hero-light">
      <header className="border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img src={ctcLogo} alt="Compare the Cloud" className="h-10" />
            <span className="hidden text-sm font-medium text-gray-600 sm:inline">
              Guidance only - Mistakes can be made. Please always check results.
            </span>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handlePrimaryCta} className="border-gray-300 hover:bg-gray-50">
              Sign in
            </Button>
            <Button onClick={handlePrimaryCta} className="bg-blue-600 hover:bg-blue-700 text-white">
              Get started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 pt-12 section-padding">
        <section className="container mx-auto px-4">
          <div className="grid gap-6 md:grid-cols-12">
            {/* Hero Section */}
            <article className="md:col-span-7 card-hero card-padding-lg halftone-overlay">
              <div className="space-y-6">
                <Badge className="w-fit bg-blue-100 text-blue-700 border-blue-200">
                  Compare the Cloud Labs
                </Badge>
                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl font-bold text-light-heading">
                    Build <span className="text-accent-blue">decision-ready</span> comparisons in under five minutes
                  </h1>
                  <p className="text-lg text-light-body max-w-2xl">
                    Felix blends your owned evidence with social sentiment and Compare the Cloud analyst data to create rapid, repeatable buyer guidance.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button size="lg" onClick={handlePrimaryCta} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Get started
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/my-reports")} className="border-gray-300 hover:bg-gray-50">
                  Browse reports
                </Button>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {heroStats.map(stat => (
                  <div key={stat.label} className="rounded-xl border border-gray-200 bg-white/80 p-4">
                    <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">{stat.value}</p>
                    <p className="mt-1 text-sm text-gray-600">{stat.description}</p>
                  </div>
                ))}
              </div>
            </article>

            {/* Hero Image */}
            <div className="md:col-span-5">
              <div className="relative h-full min-h-[400px] rounded-2xl overflow-hidden illustration-dots">
                <HeroArtwork 
                  imageUrl={heroImageUrl} 
                  videoUrl={heroVideoUrl} 
                  imageAlt={heroImageAlt} 
                  isLoading={settingsPending} 
                  size="fill" 
                  className="h-full"
                />
                <div className="absolute inset-x-6 bottom-6 z-10 max-w-sm rounded-xl bg-white/95 backdrop-blur px-4 py-3 shadow-lg">
                  <p className="font-semibold text-gray-900">See Felix in action</p>
                  <p className="mt-1 text-sm text-gray-600">
                    Watch real builds guided by Compare the Cloud analysts.
                  </p>
                </div>
              </div>
            </div>

            {/* Features Section */}
            <section className="md:col-span-7 card-hero card-padding-lg mt-6">
              <Badge className="w-fit bg-blue-100 text-blue-700 border-blue-200">
                Why analysts rely on Felix
              </Badge>
              <h2 className="mt-4 text-3xl font-bold text-light-heading">
                Guardrail every report with sentiment, telemetry, and partner alignment
              </h2>
              <p className="mt-3 text-light-body">
                Blend public sentiment, analyst evidence, and your own inputs. Felix keeps partner slots governed and prompts structured so every build is consistent.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {featureHighlights.map(feature => (
                  <div key={feature.title} className="rounded-xl border border-gray-200 bg-gradient-to-br from-white to-blue-50/30 p-4 hover-lift">
                    <div className="icon-circle mb-3">
                      <feature.icon className="h-6 w-6 icon-colored" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{feature.title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{feature.description}</p>
                    <p className="mt-2 text-xs text-gray-500">{feature.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* How it Works */}
            <section className="md:col-span-5 card-hero card-padding-lg mt-6">
              <Badge className="w-fit bg-purple-100 text-purple-700 border-purple-200">
                How it works
              </Badge>
              <h2 className="mt-4 text-2xl font-bold text-light-heading">
                Three steps to analyst-ready guidance
              </h2>
              <div className="mt-6 space-y-5">
                {workflowSteps.map((step, index) => (
                  <div key={step.title} className="flex gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-purple-100">
                      <step.icon className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Step {index + 1}
                      </p>
                      <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                      <p className="text-sm text-gray-600">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Secondary Image */}
            <div className="md:col-span-5 mt-6">
              <div className="relative h-full min-h-[300px] rounded-2xl overflow-hidden">
                <HeroArtwork 
                  imageUrl={secondaryImageUrl} 
                  imageAlt={secondaryImageAlt} 
                  isLoading={settingsPending} 
                  size="portrait" 
                  className="h-full"
                />
                <div className="absolute inset-x-6 bottom-6 z-10 rounded-xl bg-white/95 backdrop-blur px-4 py-3">
                  <span className="text-sm font-semibold text-gray-900">Analyst evidence hub</span>
                  <p className="text-xs text-gray-600 mt-1">
                    Surface scored partner contributions, telemetry, and sentiment without leaving Felix.
                  </p>
                </div>
              </div>
            </div>

            {/* Testimonial */}
            <section className="md:col-span-7 card-hero card-padding-lg mt-6">
              <Badge className="w-fit bg-green-100 text-green-700 border-green-200">
                Outcomes
              </Badge>
              <h2 className="mt-4 text-3xl font-bold text-light-heading">
                What customers are saying
              </h2>
              <p className="mt-3 text-light-body">
                Felix helps decision makers get to aligned guidance faster without sacrificing the governance Compare the Cloud demands.
              </p>
              <blockquote className="mt-6 rounded-2xl border-2 border-blue-200 bg-blue-50/50 p-6">
                <p className="text-lg italic text-gray-900">"{testimonial.quote}"</p>
                <footer className="mt-4">
                  <p className="font-semibold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-600">{testimonial.role}</p>
                </footer>
              </blockquote>
            </section>

            {/* CTA Section */}
            <section className="md:col-span-12 card-hero card-padding-lg mt-6 text-center">
              <Badge className="w-fit bg-blue-100 text-blue-700 border-blue-200 mx-auto">
                Ready to explore?
              </Badge>
              <h2 className="mt-4 text-3xl font-bold text-light-heading">Get started today</h2>
              <p className="mt-3 text-light-body max-w-xl mx-auto">
                Sign in with your Compare the Cloud credentials to start building governed reports.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <Button size="lg" onClick={handlePrimaryCta} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Sign in
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/my-reports")} className="border-gray-300 hover:bg-gray-50">
                  Explore reports
                </Button>
              </div>
            </section>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white/90 py-6">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-gray-600 sm:flex-row">
          <span>© {new Date().getFullYear()} Compare the Cloud. All rights reserved.</span>
          <div className="flex gap-4">
            <button onClick={() => handleNavigate("/privacy")} className="hover:text-blue-600">
              Privacy
            </button>
            <button onClick={() => handleNavigate("/terms")} className="hover:text-blue-600">
              Terms
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
