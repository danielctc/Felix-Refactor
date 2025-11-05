// @ts-nocheck
// Minimal Zod type stub for edge functions
export interface ZodType<T = any> {
  parse(data: unknown): T;
  safeParse(data: unknown): { success: boolean; data?: T; error?: any };
  optional(): ZodType<T | undefined>;
}

export interface ZodString extends ZodType<string> {}
export interface ZodNumber extends ZodType<number> {}
export interface ZodBoolean extends ZodType<boolean> {}

export const z: {
  string(): ZodString;
  number(): ZodNumber;
  boolean(): ZodBoolean;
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
  infer: any;
};

export default z;
