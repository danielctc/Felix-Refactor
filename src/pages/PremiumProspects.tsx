import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";

const lists = [
  {
    id: "list-1",
    name: "UK climate tech Series A",
    status: "complete",
    source: "findall",
    resultCount: 50,
    createdAt: "2025-11-20",
  },
  {
    id: "list-2",
    name: "Conference leads May",
    status: "complete",
    source: "upload",
    resultCount: 12,
    createdAt: "2025-11-18",
  },
];

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  complete: "default",
  queued: "secondary",
  running: "secondary",
  failed: "outline",
};

export default function PremiumProspects() {
  const canUseProduct = true;

  return (
    <DashboardLayout>
      <DashboardPage
        title="Prospect datasets"
        description="FindAll datasets enriched with short company profiles and funding details."
        breadcrumbs={[
          { label: "Premium", href: "/premium/prospects" },
          { label: "Prospects" },
        ]}
      >
        {!canUseProduct && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-800">
            Premium access is required for enriched prospect datasets.
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Source</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Results</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {lists.map((list) => (
                <tr key={list.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-900">
                    <Link to={`/premium/prospects/${list.id}`} className="text-indigo-600 hover:text-indigo-800">
                      {list.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2">
                    <Badge variant={statusVariant[list.status] ?? "outline"}>{list.status}</Badge>
                  </td>
                  <td className="px-4 py-2 capitalize">{list.source}</td>
                  <td className="px-4 py-2">{list.resultCount}</td>
                  <td className="px-4 py-2">
                    {new Date(list.createdAt).toLocaleDateString("en-GB")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
