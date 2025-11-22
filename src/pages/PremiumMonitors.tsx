import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";

const monitors = [
  { id: "mon-1", name: "AI policy changes", query: "major AI regulation updates worldwide", frequency: "daily", status: "active" },
  { id: "mon-2", name: "Hydrogen storage", query: "solid state hydrogen storage startups", frequency: "weekly", status: "active" },
];

const events = [
  {
    id: "evt-1",
    title: "UK consults on foundation model regulation",
    url: "https://example.com/fm-regulation",
    snippet: "Government launches a consultation on licensing framework for advanced AI models.",
    event_date: "2025-11-21",
    topic_name: "AI policy changes",
  },
  {
    id: "evt-2",
    title: "New hydrogen storage pilot in Teesside",
    url: "https://example.com/hydrogen-teesside",
    snippet: "Consortium funds a 50MWh solid-state hydrogen demonstration.",
    event_date: "2025-11-19",
    topic_name: "Hydrogen storage",
  },
];

export default function PremiumMonitors() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Topic monitors"
        description="Track live topics with Parallel Monitor results surfaced as a simple feed."
        breadcrumbs={[
          { label: "Premium", href: "/premium/monitors" },
          { label: "Monitors" },
        ]}
      >
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Active monitors</h2>
            <button className="rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white">Add topic</button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Name</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Query</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Frequency</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {monitors.map((monitor) => (
                  <tr key={monitor.id}>
                    <td className="px-4 py-2 font-medium text-slate-900">{monitor.name}</td>
                    <td className="px-4 py-2 text-slate-700">{monitor.query}</td>
                    <td className="px-4 py-2 capitalize">{monitor.frequency}</td>
                    <td className="px-4 py-2 capitalize">{monitor.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ul className="mt-4 space-y-3">
          {events.map((event) => (
            <li key={event.id} className="rounded border border-slate-200 bg-white p-3">
              <p className="text-xs text-slate-500">{new Date(event.event_date).toLocaleDateString("en-GB")}</p>
              <a href={event.url} className="block text-sm font-semibold text-slate-900">
                {event.title}
              </a>
              <p className="mt-1 text-sm text-slate-700">{event.snippet}</p>
              <p className="mt-1 text-xs text-slate-500">{event.topic_name}</p>
            </li>
          ))}
        </ul>
      </DashboardPage>
    </DashboardLayout>
  );
}
