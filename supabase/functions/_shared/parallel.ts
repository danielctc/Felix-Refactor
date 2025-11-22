export async function parallelPost(path: string, body: unknown) {
  const apiKey = Deno.env.get("PARALLEL_API_KEY");
  if (!apiKey) {
    throw new Error("PARALLEL_API_KEY not set");
  }

  const res = await fetch(`https://api.parallel.ai${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Parallel error ${res.status}: ${text}`);
  }

  return res.json();
}
