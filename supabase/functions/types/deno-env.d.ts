// @ts-nocheck
declare global {
  const Deno: {
    env: {
      get(key: string): string | undefined;
      set(key: string, value: string): void;
      has(key: string): boolean;
      toObject(): Record<string, string>;
    };
  };
}

export {};
