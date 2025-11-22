import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type PremiumUser = {
  user_id: string;
  company_name: string | null;
  job_title: string | null;
  email: string | null;
  user_type: string | null;
  is_premium: boolean | null;
};

export function AdminPremiumToggleTable() {
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-premium-users"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("user_profiles")
        .select("user_id, email, user_type, is_premium, company_name, job_title")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as PremiumUser[];
    },
  });

  const togglePremiumMutation = useMutation({
    mutationFn: async ({ userId, newValue }: { userId: string; newValue: boolean }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ 
          is_premium: newValue,
          premium_expires_at: newValue ? null : new Date().toISOString()
        })
        .eq("user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-premium-users"] });
      toast.success("Premium status updated");
    },
    onError: () => {
      toast.error("Failed to update premium status");
    },
  });

  const togglePremium = (userId: string, currentValue: boolean) => {
    togglePremiumMutation.mutate({ userId, newValue: !currentValue });
  };

  if (isLoading) {
    return <div className="p-4">Loading users...</div>;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white/60 p-4 shadow-sm">
      <h2 className="mb-2 text-base font-semibold text-slate-900">Premium access</h2>
      <p className="mb-4 text-sm text-slate-600">
        Toggle premium status per user. Updates would normally persist via an admin API.
      </p>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                User
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Role
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                Premium
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {users.map((user) => (
              <tr key={user.user_id}>
                <td className="px-4 py-2">
                  <p className="font-medium text-slate-900">
                    {user.company_name || "Unknown"}
                  </p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                  {user.job_title && (
                    <p className="text-xs text-slate-400">{user.job_title}</p>
                  )}
                </td>
                <td className="px-4 py-2">
                  <Badge variant="secondary" className="capitalize">
                    {user.user_type?.replace(/_/g, " ") || "Unknown"}
                  </Badge>
                </td>
                <td className="px-4 py-2">
                  <Switch
                    checked={user.is_premium || false}
                    onCheckedChange={() => togglePremium(user.user_id, user.is_premium || false)}
                    className="h-4 w-8"
                    disabled={togglePremiumMutation.isPending}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
