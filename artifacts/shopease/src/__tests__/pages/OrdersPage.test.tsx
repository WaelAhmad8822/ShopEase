import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import OrdersPage from "@/pages/OrdersPage";

vi.mock("@workspace/api-client-react", () => ({
  useListMyOrders: vi.fn(() => ({
    data: { data: [], total: 0, page: 1, limit: 10, totalPages: 1 },
    isLoading: false,
  })),
}));

import { useListMyOrders } from "@workspace/api-client-react";

const mockOrders = [
  {
    id: 1, orderNumber: "SE-001-100", status: "confirmed",
    paymentMethod: "cash_on_delivery",
    deliveryAddress: { street: "1 St", district: "Zamalek", city: "Cairo", phone: "01099" },
    subtotal: 99.99, deliveryFee: 30, total: 129.99,
    createdAt: new Date("2024-01-01"), updatedAt: new Date("2024-01-01"),
  },
  {
    id: 2, orderNumber: "SE-002-200", status: "delivered",
    paymentMethod: "credit_card",
    deliveryAddress: { street: "2 St", district: "Maadi", city: "Cairo", phone: "01088" },
    subtotal: 199.99, deliveryFee: 30, total: 229.99,
    createdAt: new Date("2024-02-01"), updatedAt: new Date("2024-02-02"),
  },
];

describe("OrdersPage", () => {
  beforeEach(() => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 2, page: 1, limit: 10, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
  });

  it("renders My Orders heading", () => {
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText(/My Orders/i)).toBeInTheDocument();
  });

  it("shows loading skeletons while loading", () => {
    vi.mocked(useListMyOrders).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useListMyOrders>);
    const { container } = renderWithRouter(<OrdersPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows empty state when no orders", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: [], total: 0, page: 1, limit: 10, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText(/No orders yet/i)).toBeInTheDocument();
  });

  it("renders order numbers", () => {
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText("SE-001-100")).toBeInTheDocument();
    expect(screen.getByText("SE-002-200")).toBeInTheDocument();
  });

  it("renders order status badges", () => {
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText("confirmed")).toBeInTheDocument();
    expect(screen.getByText("delivered")).toBeInTheDocument();
  });

  it("renders order totals formatted as EGP", () => {
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText(/EGP 129.99/)).toBeInTheDocument();
    expect(screen.getByText(/EGP 229.99/)).toBeInTheDocument();
  });

  it("orders are wrapped in clickable links", () => {
    renderWithRouter(<OrdersPage />);
    const links = document.querySelectorAll("a[href*='/orders/']");
    expect(links.length).toBeGreaterThanOrEqual(2);
  });

  it("shows Browse products link when no orders", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: [], total: 0, page: 1, limit: 10, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    expect(screen.getByText(/Browse products/i)).toBeInTheDocument();
  });

  it("renders pagination when totalPages > 1", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 20, page: 1, limit: 10, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    expect(screen.getByRole("button", { name: /Prev/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/i })).toBeInTheDocument();
  });

  it("Prev button is disabled on first page", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 20, page: 1, limit: 10, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    expect(screen.getByRole("button", { name: /Prev/i })).toBeDisabled();
  });

  it("clicking Next increases the page counter shown", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 20, page: 1, limit: 10, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    const nextBtn = screen.getByRole("button", { name: /Next/i });
    fireEvent.click(nextBtn);
    expect(screen.getByText(/2 \/ 3/)).toBeInTheDocument();
  });

  it("clicking Prev decreases the page counter after advancing", () => {
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 20, page: 1, limit: 10, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    fireEvent.click(screen.getByRole("button", { name: /Prev/i }));
    expect(screen.getByText(/1 \/ 3/)).toBeInTheDocument();
  });

  it("does not render pagination when totalPages is 1", () => {
    renderWithRouter(<OrdersPage />);
    expect(screen.queryByRole("button", { name: /Prev/i })).not.toBeInTheDocument();
  });

  it("passes correct page param to useListMyOrders", () => {
    vi.mocked(useListMyOrders).mockClear();
    vi.mocked(useListMyOrders).mockReturnValue({
      data: { data: mockOrders, total: 20, page: 1, limit: 10, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListMyOrders>);
    renderWithRouter(<OrdersPage />);
    const calls = vi.mocked(useListMyOrders).mock.calls;
    expect(calls[0][0]).toEqual(expect.objectContaining({ params: expect.objectContaining({ page: 1 }) }));
  });
});
