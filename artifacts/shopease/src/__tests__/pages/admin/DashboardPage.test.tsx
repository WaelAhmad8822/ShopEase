import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithRouter } from "../../helpers/renderWithRouter";
import AdminDashboardPage from "@/pages/admin/DashboardPage";

vi.mock("@workspace/api-client-react", () => ({
  useGetAdminStats: vi.fn(() => ({ data: null, isLoading: false })),
}));

import { useGetAdminStats } from "@workspace/api-client-react";

const mockStats = {
  totalUsers: 150,
  totalSellers: 20,
  totalProducts: 300,
  totalOrders: 500,
  totalRevenue: 75000,
  recentOrders: [
    {
      id: 1, orderNumber: "SE-001", status: "confirmed",
      paymentMethod: "cash_on_delivery",
      deliveryAddress: { street: "1 St", district: "D", city: "Cairo", phone: "01099" },
      subtotal: 99.99, deliveryFee: 30, total: 129.99,
      createdAt: new Date("2024-01-01"), updatedAt: new Date("2024-01-01"),
    },
  ],
};

describe("Admin DashboardPage", () => {
  beforeEach(() => {
    vi.mocked(useGetAdminStats).mockReturnValue({ data: mockStats, isLoading: false } as ReturnType<typeof useGetAdminStats>);
  });

  it("renders Admin Dashboard heading", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText(/Admin Dashboard/i)).toBeInTheDocument();
  });

  it("shows loading skeletons while loading", () => {
    vi.mocked(useGetAdminStats).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useGetAdminStats>);
    const { container } = renderWithRouter(<AdminDashboardPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders Total Users stat", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("Total Users")).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();
  });

  it("renders Sellers stat", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("Sellers")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
  });

  it("renders Products stat", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("Products")).toBeInTheDocument();
    expect(screen.getByText("300")).toBeInTheDocument();
  });

  it("renders Orders stat", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("500")).toBeInTheDocument();
  });

  it("renders Revenue stat", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText(/75,000/)).toBeInTheDocument();
  });

  it("renders Recent Orders section", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText(/Recent Orders/i)).toBeInTheDocument();
  });

  it("renders recent order rows", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText("SE-001")).toBeInTheDocument();
    expect(screen.getByText("confirmed")).toBeInTheDocument();
  });

  it("shows zeros when no data", () => {
    vi.mocked(useGetAdminStats).mockReturnValue({
      data: { totalUsers: 0, totalSellers: 0, totalProducts: 0, totalOrders: 0, totalRevenue: 0, recentOrders: [] },
      isLoading: false,
    } as ReturnType<typeof useGetAdminStats>);
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
  });

  it("renders links to Users and Orders management", () => {
    renderWithRouter(<AdminDashboardPage />);
    expect(screen.getByText(/Manage Users/i)).toBeInTheDocument();
    expect(screen.getByText(/Manage Orders/i)).toBeInTheDocument();
  });
});
