/**
 * Authentication helpers
 * Handles request authentication and token validation
 */

export type AuthResult =
  | { success: true; token: string; user: { id: string; email?: string } }
  | { success: false; status: number; message: string };

/**
 * Authenticate a request using the Authorization header
 */
export async function authenticateRequest(req: Request, requestBody?: any): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { success: false, status: 401, message: "Missing Authorization header" };
  }

  // Extract JWT token from Authorization header
  const token = authHeader.replace("Bearer ", "");
  
  try {
    // Decode JWT to extract user info
    // Since verify_jwt = true in config, Supabase already validated the token
    const parts = token.split(".");
    if (parts.length !== 3) {
      return { success: false, status: 401, message: "Invalid token format" };
    }
    
    const payload = JSON.parse(atob(parts[1]));
    
    // Check for service role token (used by process-queue)
    if (payload.role === "service_role") {
      // Service-to-service call - user_id must be in request body
      const userId = requestBody?.user_id || requestBody?._user_id;
      if (!userId) {
        return { success: false, status: 401, message: "Service call missing user_id" };
      }
      console.log("[Auth] Service role token detected, using user_id from request body:", userId);
      return {
        success: true,
        token,
        user: {
          id: userId,
          email: requestBody?.user_email
        }
      };
    }
    
    if (!payload.sub) {
      return { success: false, status: 401, message: "Invalid token payload" };
    }
    
    return {
      success: true,
      token,
      user: {
        id: payload.sub,
        email: payload.email
      }
    };
  } catch (error) {
    console.error("Token decode error:", error);
    return { success: false, status: 401, message: "Invalid token" };
  }
}
