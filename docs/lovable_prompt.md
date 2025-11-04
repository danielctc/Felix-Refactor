# Lovable Prompt: Resolve Supabase Function and Admin Prompts Type Errors

You are working in the `canvas-lens` repository. Our goal is to stop the repeated TypeScript failures shown below and to fix the runtime loader error.

```
Failed resolving types. [ERR_UNSUPPORTED_ESM_URL_SCHEME] Only file and data URLs are supported by the default ESM loader. Received protocol 'https'
    at file:///dev-server/supabase/functions/build/index.ts:3:19

supabase/functions/_shared/redaction.ts(14,16): error TS2304: Cannot find name 'Deno'.
src/pages/AdminPrompts.tsx(481,132): error TS2339: Property 'value' does not exist on type 'EventTarget & HTMLInputElement'.
... (many similar `Deno` and `event.target.value` errors) ...
```

Please deliver the following:

1. **Restore the Global Deno Shim**
   * Edit `supabase/functions/types/deno-env.d.ts` so that the ambient declaration places `Deno` on the global namespace (`declare global { const Deno: typeof import("deno").Deno }`) and keep `export {}` to preserve module status.
   * Confirm that all Supabase function files—`supabase/functions/build/index.ts`, `supabase/functions/c1/index.ts`, and the other modules listed above—compile without `Cannot find name 'Deno'` errors.

2. **Stub Remote Deno Modules for Type Checking**
   * Add or update an ambient definition file (for example, `supabase/functions/types/deno-remote-modules.d.ts`) that declares modules imported via `https://` URLs so that TypeScript does not attempt to resolve them as Node modules.
   * Reference that definition file from `tsconfig.node.json` (or the relevant shared config) using the `files` or `include` fields to ensure the loader sees the stubs, preventing `[ERR_UNSUPPORTED_ESM_URL_SCHEME]` during `tsc --project tsconfig.node.json`.

3. **Fix Admin Prompt Change Handlers**
   * In `src/pages/AdminPrompts.tsx`, replace each usage of `event.target.value` (and `e.target.value`) in `onChange` handlers with `event.currentTarget.value`, keeping the existing `ChangeEvent<HTMLInputElement>` / `ChangeEvent<HTMLTextAreaElement>` typings intact.
   * Verify the TypeScript compiler no longer reports `Property 'value' does not exist` errors for those handlers.

4. **Regression Safety**
   * Run `pnpm typecheck` (or `pnpm lint` if available) to ensure the fixes pass static analysis.
   * Call out any remaining lint warnings that are unrelated to these issues.

Provide a brief summary of the fixes, list the commands you ran, and highlight any follow-up work that might still be needed.
