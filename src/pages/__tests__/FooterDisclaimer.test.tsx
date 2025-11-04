import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { ReactNode } from "react";

import Index from "../Index";
import AdminAnalytics from "../AdminAnalytics";
import { renderWithProviders } from "@/test/utils";

const unsubscribe = vi.fn();
const getSession = vi.fn(() =>
  Promise.resolve({
    data: {
      session: {
        user: { email: "analyst@example.com" },
      },
    },
  }),
);
const onAuthStateChange = vi.fn(() => ({
  data: {
    subscription: {
      unsubscribe,
    },
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession,
      onAuthStateChange,
    },
  },
}));

vi.mock("@/components/AppSidebar", () => ({
  AppSidebar: () => <aside data-testid="app-sidebar" />,
}));

vi.mock("@/components/ui/sidebar", () => ({
  SidebarProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="sidebar-provider">{children}</div>
  ),
  SidebarTrigger: () => <button type="button">Toggle sidebar</button>,
}));

vi.mock("@/components/IconShowcase", () => ({
  IconShowcase: () => <div data-testid="icon-showcase" />,
}));

vi.mock("@/features/admin/analytics", () => ({
  AnalyticsDashboard: () => <div data-testid="analytics-dashboard" />,
}));

describe("DashboardLayout disclaimer", () => {
  beforeEach(() => {
    getSession.mockClear();
    onAuthStateChange.mockClear();
    unsubscribe.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders the disclaimer on the user dashboard canvas", async () => {
    renderWithProviders(<Index />);

    expect(
      await screen.findByText(
        "Guidance only - Mistakes can be made please always check results",
      ),
    ).toBeInTheDocument();
  });

  it("renders the disclaimer on the admin dashboard canvas", async () => {
    renderWithProviders(<AdminAnalytics />);

    expect(
      await screen.findByText(
        "Guidance only - Mistakes can be made please always check results",
      ),
    ).toBeInTheDocument();
  });
});
