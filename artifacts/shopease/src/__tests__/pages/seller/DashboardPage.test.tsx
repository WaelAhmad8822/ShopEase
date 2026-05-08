import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../../helpers/renderWithRouter";
import SellerDashboardPage from "@/pages/seller/DashboardPage";

vi.mock("@workspace/api-client-react", () => ({
  useGetDashboardSummary: vi.fn(() => ({ data: null, isLoading: false })),
}));

vi.mock("recharts", () => ({
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CartesianGrid: () => null,
}));

import { useGetDashboardSummary } from "@workspace/api-client-react";

const mockSummary = {
  totalRevenue: 12500,
  totalOrders: 75,
  ordersByStatus: { confirmed: 10, processing: 5, shipped: 3, delivered: 50, cancelled: 7 },
  topProducts: [
    { productId: 1, productName: "Widget A", revenue: 5000, quantity: 50, totalSold: 50, imageUrl: null },
  ],
  revenueChart: [
    { date: "2024-01-01", revenue: 500 },
    { date: "2024-01-02", revenue: 750 },
  ],
};

describe("Seller DashboardPage", () => {
  beforeEach(() => {
    vi.mocked(useGetDashboardSummary).mockReturnValue({ data: mockSummary, isLoading: false } as ReturnType<typeof useGetDashboardSummary>);
  });

  it("renders Seller Dashboard heading", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText(/Seller Dashboard/i)).toBeInTheDocument();
  });

  it("shows loading skeletons while loading", () => {
    vi.mocked(useGetDashboardSummary).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useGetDashboardSummary>);
    const { container } = renderWithRouter(<SellerDashboardPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders Total Revenue stat", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("Total Revenue")).toBeInTheDocument();
    expect(screen.getByText(/12,500/)).toBeInTheDocument();
  });

  it("renders Total Orders stat", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("Total Orders")).toBeInTheDocument();
    expect(screen.getByText("75")).toBeInTheDocument();
  });

  it("renders Delivered orders count", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("Delivered")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
  });

  it("renders period selector with 3 options", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("7 Days")).toBeInTheDocument();
    expect(screen.getByText("30 Days")).toBeInTheDocument();
    expect(screen.getByText("1 Year")).toBeInTheDocument();
  });

  it("changes period when button clicked", () => {
    renderWithRouter(<SellerDashboardPage />);
    const sevenDays = screen.getByText("7 Days");
    fireEvent.click(sevenDays);
    expect(vi.mocked(useGetDashboardSummary)).toHaveBeenCalled();
  });

  it("renders revenue chart", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
  });

  it("renders Top Products section with product name", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText(/Top Products/i)).toBeInTheDocument();
    expect(screen.getByText("Widget A")).toBeInTheDocument();
  });

  it("renders Manage Products quick action", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("Manage Products")).toBeInTheDocument();
  });

  it("renders View Orders quick action", () => {
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("View Orders")).toBeInTheDocument();
  });

  it("shows zero stats when data is null", () => {
    vi.mocked(useGetDashboardSummary).mockReturnValue({ data: null, isLoading: false } as ReturnType<typeof useGetDashboardSummary>);
    renderWithRouter(<SellerDashboardPage />);
    expect(screen.getByText("Total Revenue")).toBeInTheDocument();
    expect(screen.getByText(/EGP 0/)).toBeInTheDocument();
  });
});
