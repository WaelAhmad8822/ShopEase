import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import ProfilePage from "@/pages/ProfilePage";

const mockToast = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("@workspace/api-client-react", () => ({
  useGetMe: vi.fn(() => ({
    data: {
      id: "test-user-id", clerkId: "test-user-id", email: "test@example.com",
      fullName: "Test User", phone: "01012345678", role: "customer",
      avatarUrl: null, createdAt: new Date("2024-01-01"),
    },
    isLoading: false,
  })),
  useUpdateMe: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

import { useGetMe, useUpdateMe } from "@workspace/api-client-react";

const defaultMe = {
  id: "test-user-id", clerkId: "test-user-id", email: "test@example.com",
  fullName: "Test User", phone: "01012345678", role: "customer",
  avatarUrl: null, createdAt: new Date("2024-01-01"),
};

describe("ProfilePage", () => {
  beforeEach(() => {
    mockToast.mockClear();
    vi.mocked(useGetMe).mockReturnValue({ data: defaultMe, isLoading: false } as ReturnType<typeof useGetMe>);
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useUpdateMe>);
  });

  it("renders My Profile heading", () => {
    renderWithRouter(<ProfilePage />);
    expect(screen.getByText(/My Profile/i)).toBeInTheDocument();
  });

  it("shows loading state while fetching profile", () => {
    vi.mocked(useGetMe).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useGetMe>);
    const { container } = renderWithRouter(<ProfilePage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("pre-fills full name from user data", async () => {
    renderWithRouter(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue("Test User")).toBeInTheDocument();
    });
  });

  it("pre-fills phone from user data", async () => {
    renderWithRouter(<ProfilePage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue("01012345678")).toBeInTheDocument();
    });
  });

  it("shows user email as text in profile header", () => {
    renderWithRouter(<ProfilePage />);
    expect(screen.getByText("test@example.com")).toBeInTheDocument();
  });

  it("shows user role badge", () => {
    renderWithRouter(<ProfilePage />);
    expect(screen.getByText("customer")).toBeInTheDocument();
  });

  it("calls updateMe mutation when Save Changes is clicked", async () => {
    const mutateMock = vi.fn();
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    await waitFor(() => screen.getByDisplayValue("Test User"));
    const saveButton = screen.getByText(/Save Changes/i);
    fireEvent.click(saveButton);
    expect(mutateMock).toHaveBeenCalled();
  });

  it("calls updateMe with updated fullName when input is changed", async () => {
    const mutateMock = vi.fn();
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    await waitFor(() => screen.getByDisplayValue("Test User"));
    const nameInput = screen.getByDisplayValue("Test User");
    fireEvent.change(nameInput, { target: { value: "New Name" } });
    expect((nameInput as HTMLInputElement).value).toBe("New Name");
    fireEvent.click(screen.getByText(/Save Changes/i));
    expect(mutateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ fullName: "New Name" }) }),
      expect.any(Object),
    );
  });

  it("calls updateMe with updated phone when input is changed", async () => {
    const mutateMock = vi.fn();
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    await waitFor(() => screen.getByDisplayValue("01012345678"));
    const phoneInput = screen.getByDisplayValue("01012345678");
    fireEvent.change(phoneInput, { target: { value: "01099999999" } });
    expect((phoneInput as HTMLInputElement).value).toBe("01099999999");
    fireEvent.click(screen.getByText(/Save Changes/i));
    expect(mutateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ phone: "01099999999" }) }),
      expect.any(Object),
    );
  });

  it("shows success toast after successful save", async () => {
    const mutateMock = vi.fn((_, callbacks) => {
      callbacks.onSuccess();
    });
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    await waitFor(() => screen.getByDisplayValue("Test User"));
    fireEvent.click(screen.getByText(/Save Changes/i));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Profile updated" }),
    );
  });

  it("shows destructive toast on save error", async () => {
    const mutateMock = vi.fn((_, callbacks) => {
      callbacks.onError();
    });
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    await waitFor(() => screen.getByDisplayValue("Test User"));
    fireEvent.click(screen.getByText(/Save Changes/i));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Failed to update profile", variant: "destructive" }),
    );
  });

  it("Save Changes button is disabled when isPending is true", () => {
    vi.mocked(useUpdateMe).mockReturnValue({ mutate: vi.fn(), isPending: true } as ReturnType<typeof useUpdateMe>);
    renderWithRouter(<ProfilePage />);
    const btn = screen.getByRole("button", { name: /Save Changes/i });
    expect(btn).toBeDisabled();
  });

  it("renders Account Security section heading", () => {
    renderWithRouter(<ProfilePage />);
    expect(screen.getByText(/Account Security/i)).toBeInTheDocument();
  });
});
