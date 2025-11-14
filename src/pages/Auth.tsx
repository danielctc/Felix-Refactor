import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { getSupabaseClient } from "@/lib/supabase-safe";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import ctcLogo from "@/assets/ctc-logo.png";
import { SignInFormWithForgot } from "@/features/auth/components/SignInForm";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { useEmailPasswordAuth } from "@/features/auth/hooks/useEmailPasswordAuth";

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, signIn, signUp, resetPassword, updatePassword } = useEmailPasswordAuth();
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const isResettingPassword = searchParams.get("reset") === "true";

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const redirect = searchParams.get("redirect") || "/home";
    let isRedirecting = false;

    // Check for existing session first
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && !isResettingPassword && !isRedirecting) {
        isRedirecting = true;
        navigate(redirect, { replace: true });
      }
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Only redirect on SIGNED_IN event to avoid loops
      if (_event === 'SIGNED_IN' && session && !isResettingPassword && !isRedirecting) {
        isRedirecting = true;
        const nextRedirect = searchParams.get("redirect") || "/home";
        navigate(nextRedirect, { replace: true });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [navigate, searchParams, isResettingPassword]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-muted/20 pointer-events-none" />
      
      <div className="w-full max-w-md rounded-xl p-[2px] animate-fade-in relative z-10" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
        <Card className="w-full border-0 shadow-2xl" style={{ 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.01) 0%, rgba(255, 255, 255, 0.005) 50%, rgba(255, 255, 255, 0.01) 100%), hsl(var(--card))',
          backdropFilter: 'blur(8px)'
        }}>
        <CardHeader className="text-center space-y-4">
          <div className="mb-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="gap-2 border-2 border-transparent bg-clip-padding transition-all hover:shadow-lg [background-clip:padding-box,border-box] [background-origin:padding-box,border-box] [background-image:linear-gradient(hsl(var(--background)),hsl(var(--background))),var(--gradient-hero)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <img src={ctcLogo} alt="Compare the Cloud" className="h-16 transition-transform hover:scale-105" />
            <div className="w-[72px]" /> {/* Spacer for centering */}
          </div>
          <CardTitle className="text-2xl font-bold">Universal Technology Report</CardTitle>
          <CardDescription className="text-base">
            Sign in or create an account to continue
            <span className="block text-xs mt-2 text-muted-foreground/80">
              Business and professional users only
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isResettingPassword ? (
            <ResetPasswordForm 
              onSubmit={async (values) => {
                const result = await updatePassword(values);
                if (result.success) {
                  navigate("/home");
                }
                return result;
              }} 
              loading={loading === "updatePassword"}
            />
          ) : showForgotPassword ? (
            <ForgotPasswordForm 
              onSubmit={resetPassword} 
              loading={loading === "resetPassword"}
              onBackToSignIn={() => setShowForgotPassword(false)}
            />
          ) : (
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <SignInFormWithForgot 
                  onSubmit={signIn} 
                  loading={loading === "signIn"}
                  onForgotPassword={() => setShowForgotPassword(true)}
                />
              </TabsContent>

              <TabsContent value="signup">
                <SignUpForm onSubmit={signUp} loading={loading === "signUp"} />
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default Auth;
