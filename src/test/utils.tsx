import type { ReactElement, PropsWithChildren } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  type DefaultOptions,
} from "@tanstack/react-query";
import {
  MemoryRouter,
  type MemoryRouterProps,
} from "react-router-dom";

type RenderWithProvidersOptions = {
  routerProps?: MemoryRouterProps;
  queryClientOptions?: DefaultOptions;
  queryClient?: QueryClient;
} & Omit<RenderOptions, "wrapper">;

const createQueryClient = (options?: DefaultOptions) =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      ...options,
    },
  });

export function renderWithProviders(
  ui: ReactElement,
  { routerProps, queryClientOptions, queryClient, ...renderOptions }: RenderWithProvidersOptions = {},
) {
  const client =
    queryClient ??
    createQueryClient({
      ...queryClientOptions,
      queries: {
        retry: false,
        ...queryClientOptions?.queries,
      },
    });

  const Wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/"]} {...routerProps}>
        {children}
      </MemoryRouter>
    </QueryClientProvider>
  );

  const result = render(ui, { wrapper: Wrapper, ...renderOptions });

  return {
    queryClient: client,
    ...result,
  };
}
