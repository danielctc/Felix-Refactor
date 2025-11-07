// Deno global type declarations for edge functions
declare global {
  const Deno: {
    env: {
      get(key: string): string | undefined;
    };
    serve(
      handler: (request: Request) => Response | Promise<Response>,
      options?: {
        port?: number;
        hostname?: string;
        signal?: AbortSignal;
        onListen?: (params: { hostname: string; port: number }) => void;
      }
    ): void;
  };
}

export {};
