import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import CheckoutPage from "@/pages/CheckoutPage";

const mockToast = vi.fn();
const mockSetLocation = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("wouter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("wouter")>();
  return {
    ...actual,
    useLocation: () => ["/checkout", mockSetLocation],
  };
});

const mockCartWithItems = {
  id: 10,
  items: [{ id: 1, productId: 1, productName: "Widget", price: 99.99, quantity: 1, subtotal: 99.99 }],
  totalItems: 1,
  totalPrice: 99.99,
};

const mockEmptyCart = {
  id: 10,
  items: [],
  totalItems: 0,
  totalPrice: 0,
};

vi.mock("@workspace/api-client-react", () => ({
  useGetCart: vi.fn(() => ({ data: null, isLoading: false })),
  useCreateOrder: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

import { useGetCart, useCreateOrder } from "@workspace/api-client-react";

describe("CheckoutPage", () => {
  beforeEach(() => {
    mockToast.mockClear();
    mockSetLocation.mockClear();
    vi.mocked(useCreateOrder).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useCreateOrder>);
    vi.mocked(useGetCart).mockReturnValue({
      data: mockCartWithItems,
      isLoading: false,
    } as ReturnType<typeof useGetCart>);
  });

  it("renders Checkout heading", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText(/Checkout/i)).toBeInTheDocument();
  });

  it("renders delivery address section", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText(/Delivery Address/i)).toBeInTheDocument();
  });

  it("renders Street Address input field", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByPlaceholderText(/El-Tahrir/i)).toBeInTheDocument();
  });

  it("renders payment method options", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText(/Cash on Delivery/i)).toBeInTheDocument();
    expect(screen.getByText(/Credit \/ Debit Card/i)).toBeInTheDocument();
    expect(screen.getByText("Fawry")).toBeInTheDocument();
  });

  it("renders Place Order button", () => {
    renderWithRouter(<CheckoutPage />);
    const button = screen.getByRole("button", { name: /Place Order/i });
    expect(button).toBeInTheDocument();
  });

  it("shows toast error when submitting with empty required fields", () => {
    renderWithRouter(<CheckoutPage />);
    const form = document.querySelector("form")!;
    fireEvent.submit(form);
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: "destructive" }),
    );
  });

  it("shows delivery fee in order summary", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText("EGP 30")).toBeInTheDocument();
  });

  it("shows Subtotal label in summary", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText("Subtotal")).toBeInTheDocument();
  });

  it("shows Total label in summary", () => {
    renderWithRouter(<CheckoutPage />);
    const totals = screen.getAllByText(/Total/i);
    expect(totals.length).toBeGreaterThan(0);
  });

  it("handleChange updates street input value", () => {
    renderWithRouter(<CheckoutPage />);
    const streetInput = screen.getByPlaceholderText(/El-Tahrir/i);
    fireEvent.change(streetInput, { target: { name: "street", value: "123 Main St" } });
    expect((streetInput as HTMLInputElement).value).toBe("123 Main St");
  });

  it("handleChange updates district input value", () => {
    renderWithRouter(<CheckoutPage />);
    const districtInput = screen.getByPlaceholderText("Zamalek");
    fireEvent.change(districtInput, { target: { name: "district", value: "Maadi" } });
    expect((districtInput as HTMLInputElement).value).toBe("Maadi");
  });

  it("handleChange updates phone input value", () => {
    renderWithRouter(<CheckoutPage />);
    const phoneInput = screen.getByPlaceholderText(/\+20/i);
    fireEvent.change(phoneInput, { target: { name: "phone", value: "01012345678" } });
    expect((phoneInput as HTMLInputElement).value).toBe("01012345678");
  });

  it("handleChange updates note textarea value", () => {
    renderWithRouter(<CheckoutPage />);
    const noteInput = screen.getByPlaceholderText(/special instructions/i);
    fireEvent.change(noteInput, { target: { name: "note", value: "Leave at door" } });
    expect((noteInput as HTMLTextAreaElement).value).toBe("Leave at door");
  });

  it("handleChange updates postal code input value", () => {
    renderWithRouter(<CheckoutPage />);
    const postalInput = screen.getByPlaceholderText("11511");
    fireEvent.change(postalInput, { target: { name: "postalCode", value: "12345" } });
    expect((postalInput as HTMLInputElement).value).toBe("12345");
  });

  it("selecting a payment radio option updates selection indicator", () => {
    renderWithRouter(<CheckoutPage />);
    const creditCardRadio = screen.getByDisplayValue("credit_card");
    fireEvent.click(creditCardRadio);
    const selectedLabels = screen.getAllByText("Selected");
    expect(selectedLabels.length).toBeGreaterThan(0);
  });

  it("selecting Fawry payment shows Selected indicator", () => {
    renderWithRouter(<CheckoutPage />);
    const fawryRadio = screen.getByDisplayValue("fawry");
    fireEvent.click(fawryRadio);
    expect(screen.getByText("Selected")).toBeInTheDocument();
  });

  it("calls createOrder.mutate with correct data when form is fully filled", () => {
    const mockMutate = vi.fn();
    vi.mocked(useCreateOrder).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useCreateOrder>);
    renderWithRouter(<CheckoutPage />);

    fireEvent.change(screen.getByPlaceholderText(/El-Tahrir/i), { target: { name: "street", value: "123 Main St" } });
    fireEvent.change(screen.getByPlaceholderText("Zamalek"), { target: { name: "district", value: "Maadi" } });
    fireEvent.change(screen.getByPlaceholderText(/\+20/i), { target: { name: "phone", value: "01012345678" } });

    const form = document.querySelector("form")!;
    fireEvent.submit(form);

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          deliveryAddress: expect.objectContaining({
            street: "123 Main St",
            district: "Maadi",
            phone: "01012345678",
          }),
          paymentMethod: "cash_on_delivery",
        }),
      }),
      expect.any(Object),
    );
  });

  it("onSuccess callback navigates to order-confirmation page", () => {
    const mockMutate = vi.fn((_, callbacks) => {
      callbacks.onSuccess({ orderNumber: "SE-001-999" });
    });
    vi.mocked(useCreateOrder).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useCreateOrder>);
    renderWithRouter(<CheckoutPage />);

    fireEvent.change(screen.getByPlaceholderText(/El-Tahrir/i), { target: { name: "street", value: "123 Main St" } });
    fireEvent.change(screen.getByPlaceholderText("Zamalek"), { target: { name: "district", value: "Maadi" } });
    fireEvent.change(screen.getByPlaceholderText(/\+20/i), { target: { name: "phone", value: "01012345678" } });

    const form = document.querySelector("form")!;
    fireEvent.submit(form);

    expect(mockSetLocation).toHaveBeenCalledWith("/order-confirmation?orderNumber=SE-001-999");
  });

  it("onError callback shows destructive toast", () => {
    const mockMutate = vi.fn((_, callbacks) => {
      callbacks.onError();
    });
    vi.mocked(useCreateOrder).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useCreateOrder>);
    renderWithRouter(<CheckoutPage />);

    fireEvent.change(screen.getByPlaceholderText(/El-Tahrir/i), { target: { name: "street", value: "123 Main St" } });
    fireEvent.change(screen.getByPlaceholderText("Zamalek"), { target: { name: "district", value: "Maadi" } });
    fireEvent.change(screen.getByPlaceholderText(/\+20/i), { target: { name: "phone", value: "01012345678" } });

    const form = document.querySelector("form")!;
    fireEvent.submit(form);

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Failed to place order", variant: "destructive" }),
    );
  });

  it("Place Order button is disabled when cart is empty", () => {
    vi.mocked(useGetCart).mockReturnValue({
      data: mockEmptyCart,
      isLoading: false,
    } as ReturnType<typeof useGetCart>);
    renderWithRouter(<CheckoutPage />);
    const button = screen.getByRole("button", { name: /Place Order/i });
    expect(button).toBeDisabled();
  });

  it("shows Placing Order text when isPending is true", () => {
    vi.mocked(useCreateOrder).mockReturnValue({ mutate: vi.fn(), isPending: true } as ReturnType<typeof useCreateOrder>);
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText(/Placing Order/i)).toBeInTheDocument();
  });

  it("renders cart item names in order summary", () => {
    renderWithRouter(<CheckoutPage />);
    expect(screen.getByText(/Widget x1/i)).toBeInTheDocument();
  });

  it("shows correct total (subtotal + 30 delivery)", () => {
    renderWithRouter(<CheckoutPage />);
    const totalMatches = screen.getAllByText(/EGP 129.99/);
    expect(totalMatches.length).toBeGreaterThan(0);
  });

  it("city select dropdown has Cairo as default", () => {
    renderWithRouter(<CheckoutPage />);
    const citySelect = screen.getByDisplayValue("Cairo");
    expect(citySelect).toBeInTheDocument();
  });

  it("city select dropdown can be changed to Alexandria", () => {
    renderWithRouter(<CheckoutPage />);
    const citySelect = screen.getByDisplayValue("Cairo");
    fireEvent.change(citySelect, { target: { name: "city", value: "Alexandria" } });
    expect((citySelect as HTMLSelectElement).value).toBe("Alexandria");
  });
});
