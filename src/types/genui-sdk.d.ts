declare module "@thesysai/genui-sdk" {
  import type { ReactNode } from "react";

  interface ThemeProviderProps {
    readonly children?: ReactNode;
  }

  interface C1ComponentProps {
    readonly c1Response: string;
  }

  export const ThemeProvider: (props: ThemeProviderProps) => JSX.Element;
  export const C1Component: (props: C1ComponentProps) => JSX.Element;
}
