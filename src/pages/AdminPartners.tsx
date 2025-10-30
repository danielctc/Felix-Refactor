import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AdminPartnersView } from "@/features/admin/partners";
import { supabase } from "@/integrations/supabase/client";

export default function AdminPartners() {
  const [status, setStatus] = useState<"loading" | "denied" | "authorized">(
    "loading"
  );

  useEffect(() => {
    let mounted = true;

    const evaluate = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        if (mounted) setStatus("denied");
        return;
      }

      const { data, error } = await supabase.rpc("has_role", {
        _role: "admin",
        _user_id: session.user.id,
      });

      if (!mounted) return;

      if (error || !data) {
        setStatus("denied");
      } else {
        setStatus("authorized");
      }
    };

    evaluate();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DashboardLayout>
      {status === "loading" && (
        <div className="flex min-h-[200px] items-center justify-center text-muted-foreground">
          Checking permissions…
        </div>
      )}
      {status === "denied" && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          You need administrator access to manage partners.
        </div>
      )}
      {status === "authorized" && <AdminPartnersView />}
    </DashboardLayout>
  );
}
