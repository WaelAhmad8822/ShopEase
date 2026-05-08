import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";

vi.mock("@workspace/api-client-react", () => ({
  useGetOrder: vi.fn(() => ({ data: null, isLoading: false })),
}));

vi.mock("wouter", async () => {
  const actual = await vi.importActual<typeof import("wouter")>("wouter");
  return {
    ...actual,
    useParams: () => ({ id: "1" }),
  };
});

import { useGetOrder } from "@workspace/api-client-react";
import OrderDetailPage from "@/pages/OrderDetailPage";

const mockOrder = {
  id: 1,
  orderNumber: "SE-1234567890-100",
  status: "confirmed",
  paymentMethod: "cash_on_delivery",
  deliveryAddress: { street: "1 El-Tahrir St.", district: "Zamalek", city: "Cairo", phone: "01012345678" },
  subtotal: 99.99,
  deliveryFee: 30,
  total: 129.99,
  note: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  items: [
    { id: 1, productId: 1, productName: "Widget", productImageUrl: null, price: 99.99, quantity: 1, subtotal: 99.99 },
  ],
  statusHistory: [],
};

describe("OrderDetailPage", () => {
  beforeEach(() => {
    vi.mocked(useGetOrder).mockReturnValue({ data: null, isLoading: false } as ReturnType<typeof useGetOrder>);
  });

  it("shows loading skeletons while loading", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useGetOrder>);
    const { container } = renderWithRouter(<OrderDetailPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows Order not found when data is null", () => {
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText(/Order not found/i)).toBeInTheDocument();
  });

  it("shows Back to orders link when order not found", () => {
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText(/Back to orders/i)).toBeInTheDocument();
  });

  it("renders order number when order is found", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("SE-1234567890-100")).toBeInTheDocument();
  });

  it("renders order status in badge", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    const confirmed = screen.getAllByText(/confirmed/i);
    expect(confirmed.length).toBeGreaterThan(0);
  });

  it("renders order items", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("Widget")).toBeInTheDocument();
  });

  it("renders delivery address section", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText(/Delivery Address/i)).toBeInTheDocument();
    expect(screen.getByText(/Zamalek/i)).toBeInTheDocument();
  });

  it("renders order total", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText(/129.99/)).toBeInTheDocument();
  });

  it("renders items section heading", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("Items")).toBeInTheDocument();
  });

  it("renders progress steps for delivered order", () => {
    const deliveredOrder = { ...mockOrder, status: "delivered" };
    vi.mocked(useGetOrder).mockReturnValue({ data: deliveredOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    const delivered = screen.getAllByText(/delivered/i);
    expect(delivered.length).toBeGreaterThan(0);
  });

  it("hides status timeline for cancelled orders", () => {
    const cancelledOrder = { ...mockOrder, status: "cancelled" };
    vi.mocked(useGetOrder).mockReturnValue({ data: cancelledOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.queryByText("1")).not.toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });

  it("shows status timeline for non-cancelled order", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("renders item with image when productImageUrl is set", () => {
    const orderWithImage = {
      ...mockOrder,
      items: [{ ...mockOrder.items[0], productImageUrl: "https://example.com/product.jpg" }],
    };
    vi.mocked(useGetOrder).mockReturnValue({ data: orderWithImage, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    const img = document.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.src).toContain("example.com");
  });

  it("renders My Orders back link for confirmed order", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText(/My Orders/i)).toBeInTheDocument();
  });

  it("renders delivery subtotal and delivery fee", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("Subtotal")).toBeInTheDocument();
    expect(screen.getByText("Delivery")).toBeInTheDocument();
  });

  it("renders delivery address phone number", () => {
    vi.mocked(useGetOrder).mockReturnValue({ data: mockOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("01012345678")).toBeInTheDocument();
  });

  it("renders shipped status timeline steps", () => {
    const shippedOrder = { ...mockOrder, status: "shipped" };
    vi.mocked(useGetOrder).mockReturnValue({ data: shippedOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    const shipped = screen.getAllByText(/shipped/i);
    expect(shipped.length).toBeGreaterThan(0);
  });

  it("renders processing status timeline steps", () => {
    const processingOrder = { ...mockOrder, status: "processing" };
    vi.mocked(useGetOrder).mockReturnValue({ data: processingOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    const processing = screen.getAllByText(/processing/i);
    expect(processing.length).toBeGreaterThan(0);
  });

  it("renders order with unknown status using fallback color", () => {
    const unknownOrder = { ...mockOrder, status: "unknown_status" };
    vi.mocked(useGetOrder).mockReturnValue({ data: unknownOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("unknown_status")).toBeInTheDocument();
  });

  it("renders multiple items in order", () => {
    const multiItemOrder = {
      ...mockOrder,
      items: [
        { id: 1, productId: 1, productName: "Widget A", productImageUrl: null, price: 49.99, quantity: 1, subtotal: 49.99 },
        { id: 2, productId: 2, productName: "Widget B", productImageUrl: null, price: 50, quantity: 2, subtotal: 100 },
      ],
    };
    vi.mocked(useGetOrder).mockReturnValue({ data: multiItemOrder, isLoading: false } as ReturnType<typeof useGetOrder>);
    renderWithRouter(<OrderDetailPage />);
    expect(screen.getByText("Widget A")).toBeInTheDocument();
    expect(screen.getByText("Widget B")).toBeInTheDocument();
  });
});
