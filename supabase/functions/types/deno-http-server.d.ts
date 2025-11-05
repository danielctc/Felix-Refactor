// @ts-nocheck
export type ServeHandler = (request: Request) => Response | Promise<Response>;

export interface ServeInit {
  port?: number;
  hostname?: string;
  signal?: AbortSignal;
  onListen?: (params: { hostname: string; port: number }) => void;
}

export function serve(
  handler: ServeHandler,
  options?: ServeInit
): void | Promise<void>;
