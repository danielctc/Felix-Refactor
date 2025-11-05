// @ts-nocheck
// Minimal Zod type stub for edge functions
export class ZodType<T = any> {
  parse(data: unknown): T;
  safeParse(data: unknown): { success: boolean; data?: T; error?: any };
  optional(): ZodType<T | undefined>;
}

export function z<T>(): ZodType<T>;
export const z: {
  string(): ZodType<string>;
  number(): ZodType<number>;
  boolean(): ZodType<boolean>;
  object<T>(shape: any): ZodType<T>;
  array<T>(type: ZodType<T>): ZodType<T[]>;
  enum<T extends string>(values: T[]): ZodType<T>;
  union<T>(types: ZodType<any>[]): ZodType<T>;
  literal<T>(value: T): ZodType<T>;
  any(): ZodType<any>;
  unknown(): ZodType<unknown>;
  undefined(): ZodType<undefined>;
  null(): ZodType<null>;
  optional<T>(type: ZodType<T>): ZodType<T | undefined>;
  nullable<T>(type: ZodType<T>): ZodType<T | null>;
};

export default z;
