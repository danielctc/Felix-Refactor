// Thesys API Health Check
// Verifies API availability before starting expensive report generation

export async function checkThesysHealth(requestId: string): Promise<{
  healthy: boolean;
  statusCode?: number;
  error?: string;
}> {
  const thesysApiKey = Deno.env.get('THESYS_API_KEY');
  
  if (!thesysApiKey) {
    console.error(`[${requestId}] ❌ THESYS_API_KEY not configured`);
    return {
      healthy: false,
      error: 'API key not configured',
    };
  }

  try {
    console.log(`[${requestId}] 🏥 Checking Thesys API health...`);
    
    // Use a lightweight endpoint to check API availability
    // If Thesys doesn't have a /health endpoint, we use a minimal API call
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const response = await fetch('https://api.thesys.dev/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${thesysApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`[${requestId}] ⚠️ Thesys API unhealthy: ${response.status} ${response.statusText}`);
      return {
        healthy: false,
        statusCode: response.status,
        error: `API returned ${response.status}`,
      };
    }

    console.log(`[${requestId}] ✅ Thesys API is healthy`);
    return {
      healthy: true,
      statusCode: response.status,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[${requestId}] ⏱️ Thesys API health check timed out`);
      return {
        healthy: false,
        error: 'Health check timed out after 5 seconds',
      };
    }

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[${requestId}] ❌ Thesys API unreachable:`, errorMessage);
    return {
      healthy: false,
      error: errorMessage,
    };
  }
}

export async function waitForApiRecovery(
  requestId: string,
  maxWaitSeconds: number = 60
): Promise<boolean> {
  const startTime = Date.now();
  const endTime = startTime + maxWaitSeconds * 1000;
  let attempt = 1;

  console.log(`[${requestId}] ⏳ Waiting for Thesys API to recover (max ${maxWaitSeconds}s)...`);

  while (Date.now() < endTime) {
    const health = await checkThesysHealth(requestId);
    
    if (health.healthy) {
      console.log(`[${requestId}] ✅ API recovered after ${attempt} attempts`);
      return true;
    }

    console.log(`[${requestId}] Attempt ${attempt}: API still unhealthy, retrying in 10s...`);
    await new Promise((resolve) => setTimeout(() => resolve(undefined), 10000)); // Wait 10 seconds
    attempt++;
  }

  console.error(`[${requestId}] ❌ API failed to recover after ${maxWaitSeconds}s`);
  return false;
}
