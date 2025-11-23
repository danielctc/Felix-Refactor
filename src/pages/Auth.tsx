import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { getSupabaseClient } from "@/lib/supabase-safe";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import ctcLogo from "@/assets/ctc-logo.png";
import authBackground from "@/assets/auth-background.jpg";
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
    <div className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden">
      {/* Animated calming background image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat animate-bg-zoom"
        style={{ backgroundImage: `url(${authBackground})` }}
      />
      
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background/60 to-accent/10 backdrop-blur-sm" />
      
      <div className="w-full max-w-md relative z-10 animate-fade-in">
        <Card className="border border-border/50 shadow-2xl backdrop-blur-md bg-card/95">
          <CardHeader className="text-center space-y-6 pb-4">
            <div className="flex items-center justify-between mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/")}
                className="gap-2 hover:bg-primary/10 hover:text-primary transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <img 
                src={ctcLogo} 
                alt="Compare the Cloud" 
                className="h-14 transition-transform hover:scale-105" 
              />
              <div className="w-[72px]" /> {/* Spacer for centering */}
            </div>
            
            <div className="space-y-2">
              <CardTitle className="text-3xl font-heading font-bold bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
                Universal Technology Report
              </CardTitle>
              <CardDescription className="text-base text-muted-foreground">
                Sign in or create an account to continue
              </CardDescription>
              <p className="text-xs text-muted-foreground/70">
                Business and professional users only
              </p>
            </div>
          </CardHeader>
          
          <CardContent className="pt-6">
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
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="signin" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    Sign Up
                  </TabsTrigger>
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
