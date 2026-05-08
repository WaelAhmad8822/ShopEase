import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../../helpers/renderWithRouter";
import AdminUsersPage from "@/pages/admin/UsersPage";

const mockToast = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("@workspace/api-client-react", () => ({
  useAdminListUsers: vi.fn(() => ({ data: { data: [], total: 0 }, refetch: vi.fn() })),
  useAdminUpdateUserRole: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

import { useAdminListUsers, useAdminUpdateUserRole } from "@workspace/api-client-react";

type AdminListUsersReturn = ReturnType<typeof useAdminListUsers>;

const mockUsers = [
  {
    id: "user-1", clerkId: "user-1", email: "alice@example.com", fullName: "Alice Smith",
    phone: "01012345678", role: "customer", avatarUrl: null, createdAt: new Date("2024-01-01"),
  },
  {
    id: "user-2", clerkId: "user-2", email: "bob@example.com", fullName: "Bob Jones",
    phone: null, role: "seller", avatarUrl: null, createdAt: new Date("2024-02-01"),
  },
];

function makeMockReturn(overrides: Partial<AdminListUsersReturn>): AdminListUsersReturn {
  return {
    data: { data: mockUsers, total: 2 },
    refetch: vi.fn(),
    ...overrides,
  } as AdminListUsersReturn;
}

function makePagedReturn(totalPages: number): AdminListUsersReturn {
  return {
    data: { data: mockUsers, total: 50, totalPages } as AdminListUsersReturn["data"],
    refetch: vi.fn(),
  } as AdminListUsersReturn;
}

describe("Admin UsersPage", () => {
  beforeEach(() => {
    mockToast.mockClear();
    vi.mocked(useAdminListUsers).mockReturnValue(makeMockReturn({}));
    vi.mocked(useAdminUpdateUserRole).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useAdminUpdateUserRole>);
  });

  it("renders User Management heading", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText(/User Management/i)).toBeInTheDocument();
  });

  it("shows No users yet when list is empty", () => {
    vi.mocked(useAdminListUsers).mockReturnValue(
      makeMockReturn({ data: { data: [], total: 0 } }),
    );
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText(/No users yet/i)).toBeInTheDocument();
  });

  it("renders user full names", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("Alice Smith")).toBeInTheDocument();
    expect(screen.getByText("Bob Jones")).toBeInTheDocument();
  });

  it("shows user emails", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();
  });

  it("shows user role badge text", () => {
    renderWithRouter(<AdminUsersPage />);
    const customerBadges = screen.getAllByText("customer");
    expect(customerBadges.length).toBeGreaterThan(0);
    const sellerBadges = screen.getAllByText("seller");
    expect(sellerBadges.length).toBeGreaterThan(0);
  });

  it("renders table headers", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("User")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Role")).toBeInTheDocument();
  });

  it("renders Change Role dropdowns for each user", () => {
    renderWithRouter(<AdminUsersPage />);
    const selects = screen.getAllByRole("combobox");
    expect(selects.length).toBeGreaterThanOrEqual(2);
  });

  it("shows phone number for users with a phone", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("01012345678")).toBeInTheDocument();
  });

  it("shows dash for users without a phone", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows first letter of user name as avatar", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("handleRoleChange calls updateRole.mutate with correct userId and role", () => {
    const mockMutate = vi.fn();
    vi.mocked(useAdminUpdateUserRole).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useAdminUpdateUserRole>);
    renderWithRouter(<AdminUsersPage />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "admin" } });
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", data: { role: "admin" } }),
      expect.any(Object),
    );
  });

  it("shows success toast after successful role change", () => {
    const mockMutate = vi.fn((_, callbacks) => {
      callbacks.onSuccess();
    });
    vi.mocked(useAdminUpdateUserRole).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useAdminUpdateUserRole>);
    renderWithRouter(<AdminUsersPage />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "seller" } });
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: expect.stringMatching(/Role updated/i) }),
    );
  });

  it("shows destructive toast on role change error", () => {
    const mockMutate = vi.fn((_, callbacks) => {
      callbacks.onError();
    });
    vi.mocked(useAdminUpdateUserRole).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useAdminUpdateUserRole>);
    renderWithRouter(<AdminUsersPage />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "admin" } });
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Failed to update role", variant: "destructive" }),
    );
  });

  it("calls refetch after successful role change", () => {
    const mockRefetch = vi.fn();
    const mockMutate = vi.fn((_, callbacks) => {
      callbacks.onSuccess();
    });
    vi.mocked(useAdminUpdateUserRole).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useAdminUpdateUserRole>);
    vi.mocked(useAdminListUsers).mockReturnValue(makeMockReturn({ refetch: mockRefetch }));
    renderWithRouter(<AdminUsersPage />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "seller" } });
    expect(mockRefetch).toHaveBeenCalled();
  });

  it("renders Joined column header", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("Joined")).toBeInTheDocument();
  });

  it("renders Change Role column header", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("Change Role")).toBeInTheDocument();
  });

  it("renders Phone column header", () => {
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByText("Phone")).toBeInTheDocument();
  });

  it("renders pagination when totalPages > 1", () => {
    vi.mocked(useAdminListUsers).mockReturnValue(makePagedReturn(3));
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByRole("button", { name: /Prev/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/i })).toBeInTheDocument();
  });

  it("Prev pagination button is disabled on first page", () => {
    vi.mocked(useAdminListUsers).mockReturnValue(makePagedReturn(3));
    renderWithRouter(<AdminUsersPage />);
    expect(screen.getByRole("button", { name: /Prev/i })).toBeDisabled();
  });

  it("clicking Next pagination button updates page indicator", () => {
    vi.mocked(useAdminListUsers).mockReturnValue(makePagedReturn(3));
    renderWithRouter(<AdminUsersPage />);
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    expect(screen.getByText(/2 \/ 3/)).toBeInTheDocument();
  });

  it("clicking Prev after Next returns to first page", () => {
    vi.mocked(useAdminListUsers).mockReturnValue(makePagedReturn(3));
    renderWithRouter(<AdminUsersPage />);
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    fireEvent.click(screen.getByRole("button", { name: /Prev/i }));
    expect(screen.getByText(/1 \/ 3/)).toBeInTheDocument();
  });
});
