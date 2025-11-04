import type { ReactNode } from "react";

import { Shield, ShieldAlert, Timer } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// Define the type inline since it's not exported from types file
interface RiskAndRemedySummary {
  kev_cve?: {
    kev_total?: number;
    kev_open?: number;
    kev_closed?: number;
    cve_total?: number;
    items?: Array<{
      id: string;
      kev?: boolean;
      status?: string;
      note?: string;
      source_id?: string;
    }>;
  };
  response_metrics?: {
    mttr_hours?: number;
    mttr_days?: number;
    last_update?: string;
    note?: string;
  };
  owned_links?: Array<{
    url: string;
    label?: string;
    source_id?: string;
  }>;
  highlights?: Array<{
    id?: string;
    severity?: string;
    note?: string;
    status?: string;
    source_id?: string;
  }>;
  policy?: {
    kev_mttr_days?: number;
  };
  checks?: {
    open_kev?: number;
  };
}

interface SecurityResponseCardProps {
  risk?: RiskAndRemedySummary;
}

const severityVariants: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/30",
  high: "bg-red-500/10 text-red-600 dark:text-red-300 border-red-500/30",
  med: "bg-amber-500/10 text-amber-600 dark:text-amber-200 border-amber-500/30",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-200 border-amber-500/30",
  low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-200 border-emerald-500/30",
  default: "bg-muted text-muted-foreground border-muted",
};

function formatNumber(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "—";
  }

  return Number.isInteger(value) ? value.toString() : value.toFixed(1);
}

export function SecurityResponseCard({ risk }: SecurityResponseCardProps) {
  if (!risk) {
    return null;
  }

  const kev = risk.kev_cve;
  const metrics = risk.response_metrics;
  const ownedLinks = Array.isArray(risk.owned_links) ? risk.owned_links : [];
  const highlights = Array.isArray(risk.highlights) ? risk.highlights : [];
  const kevItems = Array.isArray(kev?.items) ? kev.items : [];

  const hasAnyContent = Boolean(
    (kev && (kev.kev_total !== undefined || kev.kev_open !== undefined || kev.kev_closed !== undefined || kev.cve_total !== undefined || kevItems.length > 0)) ||
    (metrics && (metrics.mttr_hours !== undefined || metrics.mttr_days !== undefined || metrics.last_update || metrics.note)) ||
    ownedLinks.length > 0 ||
    highlights.length > 0,
  );

  if (!hasAnyContent) {
    return null;
  }

  const policyTargets = risk.policy ?? {};
  const stats: Array<{ label: string; value: string; icon: ReactNode }> = [];

  if (kev) {
    stats.push({ label: "KEV total", value: formatNumber(kev.kev_total), icon: <Shield className="h-4 w-4" /> });
    stats.push({ label: "KEV open", value: formatNumber(kev.kev_open), icon: <ShieldAlert className="h-4 w-4" /> });
    stats.push({ label: "KEV closed", value: formatNumber(kev.kev_closed), icon: <Shield className="h-4 w-4" /> });
    stats.push({ label: "CVE references", value: formatNumber(kev.cve_total), icon: <Shield className="h-4 w-4" /> });
  }

  if (metrics?.mttr_hours !== undefined || metrics?.mttr_days !== undefined) {
    stats.push({ label: "MTTR (hours)", value: formatNumber(metrics?.mttr_hours ?? null), icon: <Timer className="h-4 w-4" /> });
    stats.push({ label: "MTTR (days)", value: formatNumber(metrics?.mttr_days ?? null), icon: <Timer className="h-4 w-4" /> });
  }

  if (policyTargets.kev_mttr_days !== undefined) {
    stats.push({ label: "Policy MTTR days", value: formatNumber(policyTargets.kev_mttr_days), icon: <Timer className="h-4 w-4" /> });
  }

  if (risk.checks?.open_kev !== undefined) {
    stats.push({ label: "Open KEV (check)", value: formatNumber(risk.checks.open_kev), icon: <ShieldAlert className="h-4 w-4" /> });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-lg font-semibold">Security response</CardTitle>
          <Badge variant="secondary" className="gap-1">
            <Shield className="h-3.5 w-3.5" />
            KEV / MTTR
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {stats.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-lg border bg-muted/40 p-3">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {stat.icon}
                  {stat.label}
                </div>
                <div className="mt-2 text-2xl font-semibold text-foreground">{stat.value}</div>
              </div>
            ))}
          </div>
        )}

        {metrics && (metrics.note || metrics.last_update) && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-muted-foreground">
            {metrics.note && <p className="mb-1">{metrics.note}</p>}
            {metrics.last_update && (
              <p className="text-xs">Last updated: {new Date(metrics.last_update).toLocaleString()}</p>
            )}
          </div>
        )}

        {kevItems.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-muted-foreground">Tracked KEV/CVE items</h4>
            <div className="grid gap-3">
              {kevItems.map((item) => (
                <div key={item.id} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Shield className="h-4 w-4" />
                      <span>{item.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.kev && <Badge variant="outline">KEV</Badge>}
                      {item.status && <Badge variant="secondary">{item.status}</Badge>}
                    </div>
                  </div>
                  {item.note && <p className="mt-2 text-sm text-muted-foreground">{item.note}</p>}
                  {item.source_id && (
                    <p className="mt-2 text-xs text-muted-foreground">Source: {item.source_id}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {highlights.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-muted-foreground">Security highlights</h4>
            <div className="grid gap-3">
              {highlights.map((highlight, index) => {
                const severityKey = highlight.severity?.toLowerCase() ?? "default";
                const badgeClass = severityVariants[severityKey] ?? severityVariants.default;
                return (
                  <div key={highlight.id ?? index} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium text-foreground">{highlight.id ?? `Item ${index + 1}`}</div>
                      <Badge className={badgeClass} variant="outline">
                        {highlight.severity ?? "Unspecified"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{highlight.note ?? "No additional detail provided."}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {highlight.status && <Badge variant="secondary">{highlight.status}</Badge>}
                      {highlight.source_id && <span>Source: {highlight.source_id}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {ownedLinks.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-muted-foreground">Lovable-owned coverage</h4>
            <ul className="space-y-2 text-sm">
              {ownedLinks.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline underline-offset-4"
                  >
                    {link.label ?? link.url}
                  </a>
                  {link.source_id && (
                    <span className="ml-2 text-xs text-muted-foreground">(Source: {link.source_id})</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default SecurityResponseCard;
