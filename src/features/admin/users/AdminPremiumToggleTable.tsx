import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

type PremiumUser = {
  id: string;
  name: string;
  email: string;
  userType: string;
  isPremium: boolean;
};

const initialUsers: PremiumUser[] = [
  {
    id: "u1",
    name: "Alice Harper",
    email: "alice@example.co.uk",
    userType: "end_user",
    isPremium: true,
  },
  {
    id: "u2",
    name: "Ben Carter",
    email: "ben@example.com",
    userType: "channel_partner",
    isPremium: true,
  },
  {
    id: "u3",
    name: "Clara Rhodes",
    email: "clara@vendor.co",
    userType: "vendor",
    isPremium: false,
  },
];

export function AdminPremiumToggleTable() {
  const [users, setUsers] = useState<PremiumUser[]>(initialUsers);

  const togglePremium = (id: string) => {
    setUsers((current) =>
      current.map((user) =>
        user.id === id ? { ...user, isPremium: !user.isPremium } : user
      )
    );
  };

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
              <tr key={user.id}>
                <td className="px-4 py-2">
                  <p className="font-medium text-slate-900">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </td>
                <td className="px-4 py-2">
                  <Badge variant="secondary" className="capitalize">
                    {user.userType.replace(/_/g, " ")}
                  </Badge>
                </td>
                <td className="px-4 py-2">
                  <Switch
                    checked={user.isPremium}
                    onCheckedChange={() => togglePremium(user.id)}
                    className="h-4 w-8"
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
