import { Fragment, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Switch } from "@/components/ui/switch";

type RoleKey = "end_user" | "channel_partner" | "vendor" | "distributor";

type ProductRow = {
  key: string;
  label: string;
  access: Record<RoleKey, boolean>;
  premiumOnly: Record<RoleKey, boolean>;
};

const roles: RoleKey[] = ["end_user", "channel_partner", "vendor", "distributor"];

const initialProducts: ProductRow[] = [
  {
    key: "deep_research",
    label: "Deep research report (Ultra)",
    access: { end_user: true, channel_partner: true, vendor: false, distributor: false },
    premiumOnly: { end_user: true, channel_partner: true, vendor: true, distributor: true },
  },
  {
    key: "prospect_dataset_enriched",
    label: "Prospect dataset plus enrichment",
    access: { end_user: true, channel_partner: true, vendor: false, distributor: false },
    premiumOnly: { end_user: true, channel_partner: true, vendor: true, distributor: true },
  },
  {
    key: "lead_enrichment",
    label: "Lead list enrichment",
    access: { end_user: true, channel_partner: true, vendor: false, distributor: false },
    premiumOnly: { end_user: true, channel_partner: true, vendor: true, distributor: true },
  },
  {
    key: "topic_monitor",
    label: "Topic monitor",
    access: { end_user: true, channel_partner: true, vendor: false, distributor: false },
    premiumOnly: { end_user: true, channel_partner: true, vendor: true, distributor: true },
  },
];

const humaniseRole = (role: RoleKey) => role.replace(/_/g, " ");

export default function AdminProducts() {
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);

  const toggleAccess = (productKey: string, role: RoleKey) => {
    setProducts((current) =>
      current.map((product) =>
        product.key === productKey
          ? {
              ...product,
              access: { ...product.access, [role]: !product.access[role] },
            }
          : product
      )
    );
  };

  const togglePremium = (productKey: string, role: RoleKey) => {
    setProducts((current) =>
      current.map((product) =>
        product.key === productKey
          ? {
              ...product,
              premiumOnly: { ...product.premiumOnly, [role]: !product.premiumOnly[role] },
            }
          : product
      )
    );
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Product access"
        description="Toggle availability and premium requirements for each role."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Product access" },
        ]}
      >
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white/40 p-4 shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  Product
                </th>
                {roles.map((role) => (
                  <Fragment key={role}>
                    <th className="px-4 py-2 text-xs font-medium text-slate-500">
                      {humaniseRole(role)} access
                    </th>
                    <th className="px-4 py-2 text-xs font-medium text-slate-500">
                      {humaniseRole(role)} premium only
                    </th>
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {products.map((product) => (
                <tr key={product.key}>
                  <td className="px-4 py-2 font-medium text-slate-900">{product.label}</td>
                  {roles.map((role) => (
                    <Fragment key={`${product.key}-${role}`}>
                      <td className="px-4 py-2">
                        <Switch
                          checked={product.access[role]}
                          onCheckedChange={() => toggleAccess(product.key, role)}
                          className="h-4 w-8"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Switch
                          checked={product.premiumOnly[role]}
                          onCheckedChange={() => togglePremium(product.key, role)}
                          className="h-4 w-8"
                        />
                      </td>
                    </Fragment>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
