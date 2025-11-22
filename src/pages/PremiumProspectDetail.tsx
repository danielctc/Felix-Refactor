import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";

const mockList = {
  id: "list-1",
  name: "UK climate tech Series A",
  rows: [
    {
      id: "row-1",
      company_name: "GreenSpark",
      website: "https://greenspark.uk",
      description: "Grid-aware charging hardware manufacturer",
      location: "London",
      sector: "Climate technology",
      funding_round: "Series A",
      funding_amount: 18000000,
    },
    {
      id: "row-2",
      company_name: "TidalLoop",
      website: "https://tidalloop.io",
      description: "Marine energy storage systems",
      location: "Edinburgh",
      sector: "Energy storage",
      funding_round: "Seed",
      funding_amount: 5200000,
    },
  ],
};

export default function PremiumProspectDetail() {
  const { listId } = useParams();
  const list = useMemo(() => mockList, [listId]);

  const exportCsv = () => {
    const headers = [
      "Company name",
      "Website",
      "Description",
      "Location",
      "Sector",
      "Funding round",
      "Funding amount",
    ];
    const lines = list.rows.map((row) =>
      [
        row.company_name ?? "",
        row.website ?? "",
        row.description ?? "",
        row.location ?? "",
        row.sector ?? "",
        row.funding_round ?? "",
        row.funding_amount?.toString() ?? "",
      ]
        .map((field) => `"${String(field).replace(/"/g, '""')}"`)
        .join(",")
    );

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${list.name}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title={list.name}
        description="Export enriched prospect data with a single click."
        breadcrumbs={[
          { label: "Premium", href: "/premium/prospects" },
          { label: "Prospects", href: "/premium/prospects" },
          { label: list.name },
        ]}
      >
        <button
          className="mb-4 rounded border border-slate-300 px-3 py-1 text-sm"
          onClick={exportCsv}
        >
          Export CSV
        </button>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Company name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Website</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Description</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Location</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Sector</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Funding round</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Funding amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {list.rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2 font-medium text-slate-900">{row.company_name}</td>
                  <td className="px-4 py-2">
                    <a href={row.website} className="text-indigo-600 hover:text-indigo-800" target="_blank" rel="noreferrer">
                      {row.website}
                    </a>
                  </td>
                  <td className="px-4 py-2">{row.description}</td>
                  <td className="px-4 py-2">{row.location}</td>
                  <td className="px-4 py-2">{row.sector}</td>
                  <td className="px-4 py-2">{row.funding_round}</td>
                  <td className="px-4 py-2">£{row.funding_amount?.toLocaleString("en-GB")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
