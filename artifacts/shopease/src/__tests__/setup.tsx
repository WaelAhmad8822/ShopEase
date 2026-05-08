import "@testing-library/jest-dom";
import { vi } from "vitest";

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQueryClient: vi.fn(() => ({
      cancelQueries: vi.fn(),
      getQueryData: vi.fn(),
      setQueryData: vi.fn(),
      invalidateQueries: vi.fn(),
    })),
  };
});

vi.mock("@clerk/react", () => ({
  useAuth: vi.fn(() => ({ isSignedIn: true, isLoaded: true, userId: "test-user-id" })),
  useUser: vi.fn(() => ({
    isLoaded: true,
    user: { id: "test-user-id", fullName: "Test User", primaryEmailAddress: { emailAddress: "test@example.com" }, imageUrl: "" },
  })),
  useClerk: vi.fn(() => ({ addListener: vi.fn(() => vi.fn()) })),
  ClerkProvider: ({ children }: { children: React.ReactNode }) => children,
  SignedIn: ({ children }: { children: React.ReactNode }) => children,
  SignedOut: () => null,
  UserButton: () => null,
  UserProfile: () => null,
  SignIn: () => null,
  SignUp: () => null,
  Show: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@clerk/react/internal", () => ({
  publishableKeyFromHost: () => "pk_test_mock",
}));

vi.mock("@/components/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
