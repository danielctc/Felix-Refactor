// Deno environment types module
declare namespace Deno {
  export const env: {
    get(key: string): string | undefined;
  };
}

export {};
