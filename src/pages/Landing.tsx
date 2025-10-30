import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ctcLogo from "@/assets/ctc-logo.png";

const Landing = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/home");
      } else {
        setLoading(false);
      }
    });
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="border-b bg-background">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <img src={ctcLogo} alt="Compare the Cloud" className="h-10" />
          <div className="flex gap-4">
            <Button variant="ghost" onClick={() => navigate("/auth")}>
              Sign In
            </Button>
            <Button onClick={() => navigate("/auth")}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="container mx-auto px-4 py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-6">
              Universal Technology Report
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Your comprehensive platform for technology insights, partner management, and detailed reporting.
            </p>
            <div className="flex gap-4 justify-center">
              <Button size="lg" onClick={() => navigate("/auth")}>
                Get Started
              </Button>
              <Button size="lg" variant="outline">
                Learn More
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section - Placeholder */}
        <section className="container mx-auto px-4 py-20 bg-muted/50">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold text-center mb-12">Features</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">Technology Reports</h3>
                <p className="text-muted-foreground">
                  Access comprehensive technology insights and analysis
                </p>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">Partner Management</h3>
                <p className="text-muted-foreground">
                  Manage and track your technology partners
                </p>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">Custom Dashboards</h3>
                <p className="text-muted-foreground">
                  Create personalized views of your data
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-background py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Compare the Cloud. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Landing;
