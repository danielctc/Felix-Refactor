import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ThemeProvider, C1Component as GenUIC1Component } from "@thesysai/genui-sdk";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const DEFAULT_PROMPT = "Show KPI cards and a line chart for weekly signups";

async function requestC1(prompt: string): Promise<string> {
  const response = await fetch("/api/c1", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      errorText || `Request failed with status ${response.status}`,
    );
  }

  return response.text();
}

export default function GeneratedDashboard() {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [c1Response, setC1Response] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDashboard = useCallback(
    async (promptText: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await requestC1(promptText);
        setC1Response(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load dashboard";
        setError(message);
        setC1Response(null);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchDashboard(DEFAULT_PROMPT);
  }, [fetchDashboard]);

  const isDisabled = useMemo(() => isLoading || prompt.trim().length === 0, [
    isLoading,
    prompt,
  ]);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const nextPrompt = prompt.trim();
      if (!nextPrompt) {
        return;
      }

      await fetchDashboard(nextPrompt);
    },
    [fetchDashboard, prompt],
  );

  return (
    <ThemeProvider>
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-6 py-10">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Render a generated canvas using Thesys C1 responses. Update the
            prompt below to regenerate the layout.
          </p>
        </header>

        <section>
          <form
            className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-sm"
            onSubmit={handleSubmit}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="dashboard-prompt">Prompt</Label>
              <Textarea
                id="dashboard-prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Ask for charts, tables, or cards"
                rows={3}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={isDisabled}>
                {isLoading ? "Generating…" : "Run prompt"}
              </Button>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </form>
        </section>

        <section className="min-h-[320px] rounded-lg border bg-card p-4 shadow-sm">
          {isLoading && (
            <p className="text-sm text-muted-foreground">Loading dashboard…</p>
          )}

          {!isLoading && error && (
            <p className="text-sm text-destructive">
              {error}. Try adjusting the prompt.
            </p>
          )}

          {!isLoading && !error && c1Response && (
            <GenUIC1Component c1Response={c1Response} />
          )}

          {!isLoading && !error && !c1Response && (
            <p className="text-sm text-muted-foreground">
              No dashboard data yet. Submit a prompt to generate content.
            </p>
          )}
        </section>
      </main>
    </ThemeProvider>
  );
}
