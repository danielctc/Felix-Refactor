import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, Coins, Crown } from "lucide-react";
import { useAdminUsers, useUpdateUserTokens, useUpdateSubscriptionTier } from "@/features/admin/users/hooks";
import { CreditsManager } from "@/features/admin/users/CreditsManager";

const tierColors: Record<string, string> = {
  free: "bg-muted text-muted-foreground",
  pro: "bg-primary/10 text-primary",
  enterprise: "bg-chart-1/10 text-chart-1",
};

export function UserCreditsTable() {
  const { data: users, isPending } = useAdminUsers();
  const updateTokens = useUpdateUserTokens();
  const updateTier = useUpdateSubscriptionTier();
  const [search, setSearch] = useState("");

  const filteredUsers = users?.filter(user => {
    const email = user.profile.email?.toLowerCase() || "";
    const name = `${user.profile.first_name || ""} ${user.profile.last_name || ""}`.toLowerCase();
    const searchLower = search.toLowerCase();
    return email.includes(searchLower) || name.includes(searchLower);
  }) || [];

  const handleUpdateCredits = async (userId: string, credits: number) => {
    await updateTokens.mutateAsync({ userId, tokensRemaining: credits });
  };

  const handleUpdateTier = async (userId: string, tier: string) => {
    await updateTier.mutateAsync({ userId, tier: tier as 'free' | 'pro' | 'enterprise' });
  };

  if (isPending) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="h-5 w-5" />
          User Credits Dashboard
        </CardTitle>
        <CardDescription>
          View and manage user credits and subscription tiers
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Premium</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  const userId = user.profile.user_id;
                  const email = user.profile.email || "Unknown";
                  const name = `${user.profile.first_name || ""} ${user.profile.last_name || ""}`.trim();
                  const tier = user.profile.subscription_tier || "free";

                  return (
                    <TableRow key={userId}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{name || email}</div>
                          {name && <div className="text-sm text-muted-foreground">{email}</div>}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {user.profile.company_name || "-"}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={tier}
                          onValueChange={(value) => handleUpdateTier(userId, value)}
                        >
                          <SelectTrigger className="w-[120px]">
                            <SelectValue>
                              <Badge className={tierColors[tier] || ""}>
                                {tier.toUpperCase()}
                              </Badge>
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="free">Free</SelectItem>
                            <SelectItem value="pro">Pro</SelectItem>
                            <SelectItem value="enterprise">Enterprise</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <CreditsManager
                          userId={userId}
                          userName={name || email}
                          currentCredits={user.tokensRemaining ?? null}
                          onUpdate={handleUpdateCredits}
                          isUpdating={updateTokens.isPending}
                        />
                      </TableCell>
                      <TableCell>
                        {user.profile.is_premium ? (
                          <Badge className="bg-amber-500/10 text-amber-600">
                            <Crown className="h-3 w-3 mr-1" />
                            Premium
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.profile.status === 'active' ? 'default' : 'secondary'}>
                          {user.profile.status || 'pending'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
