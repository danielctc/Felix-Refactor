import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ctcLogo from "@/assets/ctc-logo.png";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { useEmailPasswordAuth } from "@/features/auth/hooks/useEmailPasswordAuth";

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, signIn, signUp } = useEmailPasswordAuth();

  useEffect(() => {
    const redirect = searchParams.get("redirect") || "/home";

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate(redirect);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        const nextRedirect = searchParams.get("redirect") || "/home";
        navigate(nextRedirect);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <img src={ctcLogo} alt="Compare the Cloud" className="h-16" />
          </div>
          <CardTitle>Universal Technology Report</CardTitle>
          <CardDescription>Sign in or create an account to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <SignInForm onSubmit={signIn} loading={loading === "signIn"} />
            </TabsContent>

            <TabsContent value="signup">
              <SignUpForm onSubmit={signUp} loading={loading === "signUp"} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
