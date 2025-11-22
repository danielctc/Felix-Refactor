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
import heroOfficeScene from "@/assets/hero-office-scene.jpg";
import workflowOfficeScene from "@/assets/workflow-office-scene.jpg";
import ctaOfficeScene from "@/assets/cta-office-scene.jpg";
import featuresOfficeScene from "@/assets/features-office-scene.jpg";
import testimonialOfficeScene from "@/assets/testimonial-office-scene.jpg";
import secondaryOfficeScene from "@/assets/secondary-office-scene.jpg";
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
    description: "Select your comparison focus—vendor assessment, technology evaluation, or practice benchmarking. Lock in the UK market scope and configure weighting preferences for cost sensitivity, community sentiment strength, and capability importance. The wizard captures assumptions and unknowns upfront, ensuring every stakeholder understands the foundation before analysis begins. This structured approach prevents scope creep and keeps the comparison aligned with your strategic objectives.",
    icon: Compass
  },
  {
    title: "Review the build",
    description: "Felix's analysis engine synthesizes evidence from analyst contributions, Reddit community discussions, partner telemetry, and your uploaded context bundles. Review auto-matched partners ranked by tier, freshness, and evidence quality. Override cost assumptions, adjust sentiment thresholds, or refine prompts before finalizing. The governance layer ensures sponsored placements remain capped and stale profiles are hidden, maintaining trust in every recommendation surfaced to leadership.",
    icon: Timer
  },
  {
    title: "Share and iterate",
    description: "Export decision-ready reports to signed PDF for board presentations, trigger automated email summaries via Resend for stakeholder alignment, or collaborate live in Canvas view with delivery teams and partner contacts. Reports cache for 30 days with sub-2-second load times, and the system flags when major updates warrant regeneration. Version history and audit trails keep compliance teams confident while enabling rapid iteration cycles.",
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
  const heroImageUrl = appSettings?.heroImageUrl ?? heroOfficeScene;
  const heroImageAlt = appSettings?.heroImageAlt ?? "Professional analyst using Felix to build comparison reports";
  const heroVideoUrl = appSettings?.heroVideoUrl ?? undefined;
  const secondaryImageUrl = appSettings?.landingSecondaryImageUrl ?? secondaryOfficeScene;
  const secondaryImageAlt = appSettings?.landingSecondaryImageAlt ?? "Analyst reviewing Felix workflow and evidence";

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

            {/* Secondary Hero Image */}
            <div className="md:col-span-5">
              <div className="relative h-full min-h-[400px] rounded-2xl overflow-hidden">
                <img 
                  src={secondaryImageUrl}
                  alt={secondaryImageAlt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-6 bottom-6 z-10 rounded-xl bg-white/95 backdrop-blur px-4 py-3">
                  <p className="font-semibold text-gray-900">Trusted by analysts</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Join UK enterprise teams building governed comparisons daily.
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

            {/* Features Image */}
            <div className="md:col-span-5 mt-6">
              <div className="relative h-full min-h-[400px] rounded-2xl overflow-hidden">
                <img 
                  src={featuresOfficeScene}
                  alt="Professional using Felix features"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* How it Works */}
            <section className="md:col-span-12 card-hero card-padding-lg mt-6">
              <div className="grid gap-8 md:grid-cols-12">
                <div className="md:col-span-7">
                  <Badge className="w-fit bg-purple-100 text-purple-700 border-purple-200">
                    How it works
                  </Badge>
                  <h2 className="mt-4 text-2xl font-bold text-light-heading">
                    Three steps to analyst-ready guidance
                  </h2>
                  <div className="mt-6 space-y-6">
                    {workflowSteps.map((step, index) => (
                      <div key={step.title} className="flex gap-4">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-purple-100">
                          <step.icon className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Step {index + 1}
                          </p>
                          <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                          <p className="text-sm leading-relaxed text-gray-600">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-5">
                  <div className="relative h-full min-h-[500px] rounded-2xl overflow-hidden">
                    <img 
                      src={workflowOfficeScene}
                      alt="Professional using Felix workflow"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-6 bottom-6 z-10 rounded-xl bg-white/95 backdrop-blur px-4 py-3">
                      <span className="text-sm font-semibold text-gray-900">Streamlined workflow</span>
                      <p className="text-xs text-gray-600 mt-1">
                        From decision framing to stakeholder alignment in under five minutes.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>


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

            {/* Testimonial Image */}
            <div className="md:col-span-5 mt-6">
              <div className="relative h-full min-h-[400px] rounded-2xl overflow-hidden">
                <img 
                  src={testimonialOfficeScene}
                  alt="Professional analyst testimonial"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* CTA Section */}
            <section className="md:col-span-12 mt-6">
              <div className="relative rounded-2xl overflow-hidden card-hero card-padding-lg">
                <div className="absolute inset-0 opacity-30">
                  <img 
                    src={ctaOfficeScene}
                    alt="Collaborative team using Felix"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="relative z-10 text-center">
                  <Badge className="w-fit bg-blue-100 text-blue-700 border-blue-200 mx-auto">
                    Ready to explore?
                  </Badge>
                  <h2 className="mt-4 text-3xl font-bold text-light-heading">Get started today</h2>
                  <p className="mt-3 text-light-body max-w-xl mx-auto">
                    Sign in with your Compare the Cloud credentials to start building governed reports that deliver decision-ready guidance in under five minutes.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                    <Button size="lg" onClick={handlePrimaryCta} className="bg-blue-600 hover:bg-blue-700 text-white">
                      Sign in
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => navigate("/my-reports")} className="border-gray-300 hover:bg-gray-50">
                      Explore reports
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white/90 py-6">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 text-sm text-gray-600 sm:flex-row">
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
          <div className="mt-4 text-center text-xs text-gray-500">
            Guidance only - Mistakes can be made. Please always check results.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
