import * as zodImport from "zod";
import type { infer as zodInfer } from "zod";

export const z = zodImport;
export type infer<T> = zodInfer<T>;
export * from "zod";
