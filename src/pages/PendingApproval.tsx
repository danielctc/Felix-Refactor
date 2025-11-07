import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, LogOut, RefreshCw } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ctcLogo from "@/assets/ctc-logo.png";
import { toast } from "sonner";

export default function PendingApproval() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) {
        setEmail(user.email);
      }
    };
    getUser();
  }, []);

  const handleCheckStatus = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error("Backend not available");
      return;
    }
    
    setChecking(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("status")
        .eq("user_id", user.id)
        .single();

      if (profile?.status === "active") {
        toast.success("Your account has been approved!");
        navigate("/home");
      } else if (profile?.status === "disabled") {
        toast.error("Your account has been disabled. Please contact support.");
      } else {
        toast.info("Your account is still pending approval");
      }
    } catch (error) {
      console.error("Error checking status:", error);
      toast.error("Failed to check approval status");
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    navigate("/auth");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <img src={ctcLogo} alt="Compare the Cloud" className="h-16 w-auto" />
          </div>
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-warning/10 p-4">
              <Clock className="h-8 w-8 text-warning" />
            </div>
          </div>
          <CardTitle className="text-2xl">Account Pending Approval</CardTitle>
          <CardDescription>
            Your account is awaiting administrator approval
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2 rounded-lg bg-muted/50 p-4 text-sm">
            <p className="font-medium">What happens next?</p>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground">
              <li>An administrator will review your account</li>
              <li>You'll receive an email once approved</li>
              <li>Check back here to see your status</li>
            </ul>
          </div>

          {email && (
            <div className="rounded-lg border p-3 text-sm">
              <p className="text-muted-foreground">Account email:</p>
              <p className="font-medium">{email}</p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Button
              onClick={handleCheckStatus}
              disabled={checking}
              className="w-full"
            >
              {checking ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Check Approval Status
                </>
              )}
            </Button>
            <Button
              onClick={handleSignOut}
              variant="outline"
              className="w-full"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Need help? Contact your system administrator
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
