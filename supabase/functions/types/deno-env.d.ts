/// <reference no-default-lib="true"/>

declare global {
  namespace Deno {
    export namespace env {
      export function get(key: string): string | undefined;
    }
  }
}

export {};
