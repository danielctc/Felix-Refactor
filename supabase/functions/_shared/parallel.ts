export async function parallelPost(
  path: string,
  body: unknown,
  options?: { betaVersion?: string }
) {
  const apiKey = Deno.env.get("PARALLEL_API_KEY");
  if (!apiKey) {
    throw new Error("PARALLEL_API_KEY not set");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
  };

  // Add beta headers for specific APIs
  if (options?.betaVersion) {
    headers["parallel-beta"] = options.betaVersion;
  } else if (path.includes("/findall/")) {
    headers["parallel-beta"] = "findall-2025-09-15";
  } else if (path.includes("/search/") || path.includes("/extract/")) {
    headers["parallel-beta"] = "search-extract-2025-10-10";
  }

  const res = await fetch(`https://api.parallel.ai${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    // Specific error handling
    if (res.status === 429) {
      throw new Error("RATE_LIMIT: Parallel API rate limit exceeded");
    }
    if (res.status === 402) {
      throw new Error("QUOTA_EXCEEDED: Parallel API quota exceeded");
    }
    throw new Error(`Parallel error ${res.status}: ${text}`);
  }

  return res.json();
}

export async function parallelGet(path: string) {
  const apiKey = Deno.env.get("PARALLEL_API_KEY");
  if (!apiKey) {
    throw new Error("PARALLEL_API_KEY not set");
  }

  const res = await fetch(`https://api.parallel.ai${path}`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    // Specific error handling
    if (res.status === 429) {
      throw new Error("RATE_LIMIT: Parallel API rate limit exceeded");
    }
    if (res.status === 402) {
      throw new Error("QUOTA_EXCEEDED: Parallel API quota exceeded");
    }
    throw new Error(`Parallel error ${res.status}: ${text}`);
  }

  return res.json();
}
