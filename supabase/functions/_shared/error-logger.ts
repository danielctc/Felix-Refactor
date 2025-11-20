import { createClient } from "@supabase/supabase-js";
import { categorizeError, formatErrorForLogging } from "./error-categorizer.ts";

interface LogErrorParams {
  functionName: string;
  error: Error | unknown;
  requestId?: string;
  userId?: string;
  metadata?: Record<string, any>;
}

export async function logEdgeFunctionError({
  functionName,
  error,
  requestId,
  userId,
  metadata = {},
}: LogErrorParams) {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : null;
    const categorizedError = formatErrorForLogging(error);

    await supabase.from("edge_function_errors").insert({
      function_name: functionName,
      error_message: errorMessage,
      error_stack: errorStack,
      request_id: requestId,
      user_id: userId,
      metadata: {
        ...metadata,
        ...categorizedError,
        timestamp: new Date().toISOString(),
        errorType: error instanceof Error ? error.constructor.name : typeof error,
      },
    });

    const { category, severity } = categorizeError(error);
    console.error(`[${functionName}] [${category}] [${severity}] Error logged:`, errorMessage);
  } catch (logError) {
    // Don't let logging errors break the function
    console.error("Failed to log error to database:", logError);
  }
}

/**
 * Wraps an edge function handler with automatic error logging
 */
export function withErrorLogging(
  functionName: string,
  handler: (req: Request) => Promise<Response>
) {
  return async (req: Request): Promise<Response> => {
    try {
      return await handler(req);
    } catch (error) {
      // Extract user ID from auth header if available
      const authHeader = req.headers.get("authorization");
      let userId: string | undefined;
      
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const token = authHeader.substring(7);
          const payload = JSON.parse(atob(token.split(".")[1]));
          userId = payload.sub;
        } catch {
          // Ignore token parsing errors
        }
      }

      // Log the error
      await logEdgeFunctionError({
        functionName,
        error,
        requestId: crypto.randomUUID(),
        userId,
        metadata: {
          method: req.method,
          url: req.url,
        },
      });

      // Return error response
      const errorMessage = error instanceof Error ? error.message : "Internal server error";
      return new Response(
        JSON.stringify({ error: errorMessage }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  };
}
