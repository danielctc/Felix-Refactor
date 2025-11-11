// Centralized error logging for edge functions
declare function createClient(url: string, key: string, options?: any): any;

export async function logEdgeFunctionError(
  functionName: string,
  error: Error | any,
  requestId: string,
  userId?: string,
  additionalMetadata?: Record<string, any>
): Promise<void> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey);

    await supabase.from('edge_function_errors').insert({
      function_name: functionName,
      error_message: error?.message || String(error),
      error_stack: error?.stack || null,
      request_id: requestId,
      user_id: userId || null,
      metadata: {
        timestamp: new Date().toISOString(),
        ...additionalMetadata
      }
    });

    console.log(`[${functionName}] Error logged with ID: ${requestId}`);
  } catch (logError) {
    // If logging fails, at least console log it
    console.error(`[${functionName}] Failed to log error to database:`, logError);
    console.error(`[${functionName}] Original error:`, error);
  }
}

// Helper to generate short request IDs
export function generateRequestId(): string {
  return crypto.randomUUID().split('-')[0];
}
