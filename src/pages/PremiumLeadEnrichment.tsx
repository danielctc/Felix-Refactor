import { type ChangeEvent, type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";

export default function PremiumLeadEnrichment() {
  const navigate = useNavigate();
  const [fileName, setFileName] = useState<string>("");

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    navigate("/premium/prospects/list-2");
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Lead enrichment"
        description="Upload a CSV, map your columns, and receive enriched rows in moments."
        breadcrumbs={[
          { label: "Premium", href: "/premium/prospects" },
          { label: "Lead enrichment" },
        ]}
      >
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white/70 p-4 shadow-sm">
          <div>
            <label className="block text-sm font-medium text-slate-700">Upload CSV</label>
            <input
              type="file"
              accept=".csv"
              className="mt-2 block w-full text-sm text-slate-700"
              onChange={handleFile}
            />
            {fileName && <p className="mt-1 text-xs text-slate-500">Selected: {fileName}</p>}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {["Company name column", "Website column", "Notes column"].map((label) => (
              <div key={label}>
                <label className="block text-sm font-medium text-slate-700">{label}</label>
                <select className="mt-2 block w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-800">
                  <option>Auto-detect</option>
                  <option>Column A</option>
                  <option>Column B</option>
                  <option>Column C</option>
                </select>
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Start enrichment
          </button>
        </form>
      </DashboardPage>
    </DashboardLayout>
  );
}
