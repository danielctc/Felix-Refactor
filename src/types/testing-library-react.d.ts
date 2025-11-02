declare module "@testing-library/react" {
  import type { ReactElement } from "react";

  export interface RenderOptions {
    wrapper?: React.ComponentType<any>;
    baseElement?: Element | DocumentFragment;
    container?: Element | DocumentFragment;
  }

  export interface RenderResult {
    container: HTMLElement;
    baseElement: HTMLElement;
    rerender: (ui: ReactElement) => void;
    unmount: () => void;
    getByText: (text: string | RegExp) => HTMLElement;
    getAllByText: (text: string | RegExp) => HTMLElement[];
    queryByText: (text: string | RegExp) => HTMLElement | null;
    getByRole: (role: string, options?: any) => HTMLElement;
    getByTestId: (id: string) => HTMLElement;
    queryByRole: (role: string, options?: any) => HTMLElement | null;
    findByText: (text: string | RegExp) => Promise<HTMLElement>;
  }

  export function render(ui: ReactElement, options?: RenderOptions): RenderResult;
  export const screen: Record<string, any>;
  export const waitFor: <T>(callback: () => T | Promise<T>, options?: unknown) => Promise<T>;
  export const fireEvent: Record<string, (...args: any[]) => any> & {
    (element: Element, event: Event): boolean;
    click(element: Element, init?: EventInit): boolean;
    change(element: Element, init?: { target?: { value?: string } }): boolean;
  };
}
