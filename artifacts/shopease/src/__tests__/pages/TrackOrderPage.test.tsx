import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import TrackOrderPage from "@/pages/TrackOrderPage";

vi.mock("@workspace/api-client-react", () => ({
  useTrackOrder: vi.fn(() => ({ data: null, isLoading: false, isError: false })),
}));

import { useTrackOrder } from "@workspace/api-client-react";

const mockTrackingData = {
  orderNumber: "SE-TRACK-100",
  status: "delivered",
  statusHistory: [
    { status: "confirmed", createdAt: new Date("2024-01-01"), note: "Order confirmed" },
    { status: "shipped", createdAt: new Date("2024-01-02"), note: "Package shipped" },
    { status: "delivered", createdAt: new Date("2024-01-03"), note: "Package delivered" },
  ],
  estimatedDelivery: null,
};

describe("TrackOrderPage", () => {
  beforeEach(() => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: null, isLoading: false, isError: false,
    } as ReturnType<typeof useTrackOrder>);
  });

  it("renders Track Your Order heading", () => {
    renderWithRouter(<TrackOrderPage />);
    expect(screen.getByText(/Track Your Order/i)).toBeInTheDocument();
  });

  it("renders order number input field", () => {
    renderWithRouter(<TrackOrderPage />);
    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
  });

  it("renders search button", () => {
    renderWithRouter(<TrackOrderPage />);
    const button = screen.getByRole("button");
    expect(button).toBeInTheDocument();
  });

  it("shows loading spinner while fetching", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: null, isLoading: true, isError: false,
    } as ReturnType<typeof useTrackOrder>);
    const { container } = renderWithRouter(<TrackOrderPage />);
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("shows error message when order not found", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: null, isLoading: false, isError: true,
    } as ReturnType<typeof useTrackOrder>);
    renderWithRouter(<TrackOrderPage />);
    expect(screen.getByText(/Order not found/i)).toBeInTheDocument();
  });

  it("renders order number when order is found", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: mockTrackingData, isLoading: false, isError: false,
    } as ReturnType<typeof useTrackOrder>);
    renderWithRouter(<TrackOrderPage />);
    expect(screen.getByText("SE-TRACK-100")).toBeInTheDocument();
  });

  it("renders current status when order is found", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: mockTrackingData, isLoading: false, isError: false,
    } as ReturnType<typeof useTrackOrder>);
    renderWithRouter(<TrackOrderPage />);
    const delivered = screen.getAllByText(/delivered/i);
    expect(delivered.length).toBeGreaterThan(0);
  });

  it("shows Status History heading when order is found", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: mockTrackingData, isLoading: false, isError: false,
    } as ReturnType<typeof useTrackOrder>);
    renderWithRouter(<TrackOrderPage />);
    expect(screen.getByText(/Status History/i)).toBeInTheDocument();
  });

  it("shows history notes when order is found", () => {
    vi.mocked(useTrackOrder).mockReturnValue({
      data: mockTrackingData, isLoading: false, isError: false,
    } as ReturnType<typeof useTrackOrder>);
    renderWithRouter(<TrackOrderPage />);
    expect(screen.getByText("Order confirmed")).toBeInTheDocument();
    expect(screen.getByText("Package shipped")).toBeInTheDocument();
  });

  it("updates search when form is submitted", () => {
    renderWithRouter(<TrackOrderPage />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "SE-111-222" } });
    fireEvent.submit(input.closest("form")!);
    expect(vi.mocked(useTrackOrder)).toHaveBeenCalled();
  });
});
