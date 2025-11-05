// @ts-nocheck
// Minimal Zod type stub for preview typechecker
export interface ZodType<T = any> {
  parse(data: unknown): T;
  optional(): ZodType<T | undefined>;
}

export interface ZodString extends ZodType<string> {
  min(length: number): ZodString;
  max(length: number): ZodString;
  uuid(): ZodString;
}

export interface ZodNumber extends ZodType<number> {}

export interface ZodArray<T> extends ZodType<T[]> {
  max(length: number): ZodArray<T>;
}

export interface ZodRecord<T> extends ZodType<Record<string, T>> {}

export interface ZodObject<T> extends ZodType<T> {}

export class ZodError extends Error {
  errors: any[];
}

export const z: {
  object<T>(shape: any): ZodObject<T>;
  string(): ZodString;
  number(): ZodNumber;
  array<T>(type: ZodType<T>): ZodArray<T>;
  record<T>(type: ZodType<T>): ZodRecord<T>;
  unknown(): ZodType<unknown>;
  infer<T extends ZodType>(schema: T): T extends ZodType<infer U> ? U : never;
  ZodError: typeof ZodError;
};
