import { act } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { within } from "@testing-library/react";

import Auth from "../Auth";
import { renderWithProviders } from "@/test/utils";
import userEvent from "@/test/user-event";

const navigateMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const signUpMock = vi.fn();
const getSessionMock = vi.fn();
const onAuthStateChangeMock = vi.fn();
const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: signInWithPasswordMock,
      signUp: signUpMock,
      getSession: getSessionMock,
      onAuthStateChange: onAuthStateChangeMock,
    },
  },
}));

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe("Auth page", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    signInWithPasswordMock.mockResolvedValue({ error: null });
    signUpMock.mockResolvedValue({ error: null });
    getSessionMock.mockResolvedValue({ data: { session: null } });
    onAuthStateChangeMock.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
    toastSuccessMock.mockReset();
    toastErrorMock.mockReset();
  });

  it("submits sign-in credentials", async () => {
    const view = renderWithProviders(<Auth />, { routerProps: { initialEntries: ["/auth"] } });
    const user = userEvent.setup();

    const signInPanel = view.getByRole("tabpanel", { name: /sign in/i });

    await user.type(within(signInPanel).getByLabelText(/Email/i), "user@example.com");
    await user.type(within(signInPanel).getByLabelText(/^Password$/i), "password123");

    await user.click(within(signInPanel).getByRole("button", { name: /sign in/i }));

    expect(signInWithPasswordMock).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "password123",
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Signed in successfully!");
  });

  it("shows inline feedback when sign-in fails", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({
      error: { message: "Invalid login credentials" },
    });

    const view = renderWithProviders(<Auth />, { routerProps: { initialEntries: ["/auth"] } });
    const user = userEvent.setup();

    const signInPanel = view.getByRole("tabpanel", { name: /sign in/i });

    await user.type(within(signInPanel).getByLabelText(/Email/i), "user@example.com");
    await user.type(within(signInPanel).getByLabelText(/^Password$/i), "password123");

    await user.click(within(signInPanel).getByRole("button", { name: /sign in/i }));

    expect(toastErrorMock).toHaveBeenCalledWith("Invalid email or password");
    expect(await view.findByText(/Invalid email or password/i)).toBeInTheDocument();
  });

  it("shows a validation message when sign-up passwords do not match", async () => {
    const view = renderWithProviders(<Auth />, { routerProps: { initialEntries: ["/auth"] } });
    const user = userEvent.setup();

    await user.click(view.getByRole("tab", { name: /sign up/i }));
    const signUpPanel = view.getByRole("tabpanel", { name: /sign up/i });

    await user.type(within(signUpPanel).getByLabelText(/First Name/i), "Jane");
    await user.type(within(signUpPanel).getByLabelText(/Last Name/i), "Doe");
    await user.type(within(signUpPanel).getByLabelText(/Company Email/i), "jane@example.com");
    await user.type(within(signUpPanel).getByLabelText(/Company Name/i), "Acme Corp");
    await user.type(within(signUpPanel).getByLabelText(/Job Title/i), "Manager");

    await user.type(within(signUpPanel).getAllByLabelText(/Password/i)[0], "secret123");
    await user.type(within(signUpPanel).getByLabelText(/Confirm Password/i), "secret");

    await user.click(within(signUpPanel).getByRole("button", { name: /sign up/i }));

    expect(within(signUpPanel).getByText(/Passwords do not match/i)).toBeInTheDocument();
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("submits sign-up values", async () => {
    const view = renderWithProviders(<Auth />, { routerProps: { initialEntries: ["/auth?redirect=/dashboard"] } });
    const user = userEvent.setup();

    await user.click(view.getByRole("tab", { name: /sign up/i }));
    const signUpPanel = view.getByRole("tabpanel", { name: /sign up/i });

    await user.type(within(signUpPanel).getByLabelText(/First Name/i), "Maya");
    await user.type(within(signUpPanel).getByLabelText(/Last Name/i), "Rivera");
    await user.type(within(signUpPanel).getByLabelText(/Company Email/i), "maya@example.com");
    await user.type(within(signUpPanel).getByLabelText(/Company Name/i), "Nimbus Labs");
    await user.type(within(signUpPanel).getByLabelText(/Job Title/i), "Director");

    const userTypeSelect = within(signUpPanel).getByLabelText(/I am an/i) as HTMLSelectElement;
    await act(async () => {
      userTypeSelect.value = "vendor";
      userTypeSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });

    await user.type(within(signUpPanel).getAllByLabelText(/Password/i)[0], "supersecret");
    await user.type(within(signUpPanel).getByLabelText(/Confirm Password/i), "supersecret");

    await user.click(within(signUpPanel).getByRole("button", { name: /sign up/i }));

    expect(signUpMock).toHaveBeenCalledWith({
      email: "maya@example.com",
      password: "supersecret",
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          first_name: "Maya",
          last_name: "Rivera",
          company_name: "Nimbus Labs",
          job_title: "Director",
          user_type: "vendor",
        },
      },
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Account created successfully!");
  });

  it("surfaces a sign-up error message when the email already exists", async () => {
    signUpMock.mockResolvedValueOnce({
      error: { message: "User already registered" },
    });

    const view = renderWithProviders(<Auth />, { routerProps: { initialEntries: ["/auth"] } });
    const user = userEvent.setup();

    await user.click(view.getByRole("tab", { name: /sign up/i }));
    const signUpPanel = view.getByRole("tabpanel", { name: /sign up/i });

    await user.type(within(signUpPanel).getByLabelText(/First Name/i), "Sam");
    await user.type(within(signUpPanel).getByLabelText(/Last Name/i), "Stone");
    await user.type(within(signUpPanel).getByLabelText(/Company Email/i), "sam@example.com");
    await user.type(within(signUpPanel).getByLabelText(/Company Name/i), "Stone Labs");
    await user.type(within(signUpPanel).getByLabelText(/Job Title/i), "Lead");
    await user.type(within(signUpPanel).getAllByLabelText(/Password/i)[0], "secret123");
    await user.type(within(signUpPanel).getByLabelText(/Confirm Password/i), "secret123");

    await user.click(within(signUpPanel).getByRole("button", { name: /sign up/i }));

    expect(toastErrorMock).toHaveBeenCalledWith(
      "This email is already registered. Please sign in instead.",
    );
    expect(
      await view.findByText(/This email is already registered. Please sign in instead./i),
    ).toBeInTheDocument();
  });
});
