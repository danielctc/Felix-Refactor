// Deno global type declarations for edge functions
declare namespace Deno {
  export namespace env {
    export function get(key: string): string | undefined;
  }
  
  export interface ServeOptions {
    port?: number;
    hostname?: string;
    signal?: AbortSignal;
    onListen?: (params: { hostname: string; port: number }) => void;
  }
  
  export function serve(
    handler: (request: Request) => Response | Promise<Response>,
    options?: ServeOptions
  ): void;
}

// Global User type for Supabase Auth
declare global {
  interface User {
    id: string;
    email?: string;
    [key: string]: any;
  }
  
  interface SupabaseClient<T = any> {
    auth: {
      getUser(jwt?: string): Promise<{ data: { user: User | null }; error: any }>;
    };
    from(table: string): any;
    rpc(fn: string, params?: any): any;
  }
}

export {};
