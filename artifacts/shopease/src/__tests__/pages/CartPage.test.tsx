import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import CartPage from "@/pages/CartPage";
import { useAuth } from "@clerk/react";

const mockToast = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("@workspace/api-client-react", () => ({
  useGetCart: vi.fn(() => ({ data: null, isLoading: false })),
  useUpdateCartItem: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useRemoveCartItem: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useClearCart: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  getGetCartQueryKey: vi.fn(() => ["/api/cart"]),
}));

import {
  useGetCart,
  useUpdateCartItem,
  useRemoveCartItem,
  useClearCart,
} from "@workspace/api-client-react";

const mockCartData = {
  id: 10,
  items: [
    {
      id: 100, productId: 1, productName: "Test Widget", productImageUrl: null,
      price: 49.99, quantity: 2, subtotal: 99.98, inStock: true,
    },
  ],
  totalItems: 2,
  totalPrice: 99.98,
};

const mockCartWithImage = {
  id: 10,
  items: [
    {
      id: 100, productId: 1, productName: "Test Widget", productImageUrl: "https://example.com/img.jpg",
      price: 49.99, quantity: 2, subtotal: 99.98, inStock: true,
    },
  ],
  totalItems: 2,
  totalPrice: 99.98,
};

const mockCartOutOfStock = {
  id: 10,
  items: [
    {
      id: 100, productId: 1, productName: "Test Widget", productImageUrl: null,
      price: 49.99, quantity: 2, subtotal: 99.98, inStock: false,
    },
  ],
  totalItems: 2,
  totalPrice: 99.98,
};

describe("CartPage", () => {
  beforeEach(() => {
    mockToast.mockClear();
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetCart).mockReturnValue({ data: mockCartData, isLoading: false } as ReturnType<typeof useGetCart>);
    vi.mocked(useUpdateCartItem).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useUpdateCartItem>);
    vi.mocked(useRemoveCartItem).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useRemoveCartItem>);
    vi.mocked(useClearCart).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useClearCart>);
  });

  it("shows sign-in prompt when user is not authenticated", () => {
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: false, isLoaded: true } as ReturnType<typeof useAuth>);
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Sign in to view your cart/i)).toBeInTheDocument();
  });

  it("shows loading skeletons while loading", () => {
    vi.mocked(useGetCart).mockReturnValue({ data: null, isLoading: true } as ReturnType<typeof useGetCart>);
    const { container } = renderWithRouter(<CartPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows empty cart message when cart has no items", () => {
    vi.mocked(useGetCart).mockReturnValue({
      data: { id: 10, items: [], totalItems: 0, totalPrice: 0 },
      isLoading: false,
    } as ReturnType<typeof useGetCart>);
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Your cart is empty/i)).toBeInTheDocument();
  });

  it("renders cart items", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText("Test Widget")).toBeInTheDocument();
  });

  it("shows item price", () => {
    renderWithRouter(<CartPage />);
    const priceElements = screen.getAllByText(/EGP 49.99/i);
    expect(priceElements.length).toBeGreaterThan(0);
  });

  it("shows order summary section", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Order Summary/i)).toBeInTheDocument();
  });

  it("shows total price in summary", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Subtotal/i)).toBeInTheDocument();
  });

  it("shows proceed to checkout button", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Proceed to Checkout/i)).toBeInTheDocument();
  });

  it("shows delivery fee amount", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText("EGP 30")).toBeInTheDocument();
  });

  it("shows item quantity", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("clicking Clear all calls clearCart.mutate", () => {
    const mockMutate = vi.fn();
    vi.mocked(useClearCart).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useClearCart>);
    renderWithRouter(<CartPage />);
    const clearBtn = screen.getByText(/Clear all/i);
    fireEvent.click(clearBtn);
    expect(mockMutate).toHaveBeenCalled();
  });

  it("clearCart onSuccess callback shows toast", () => {
    // The mutation.onSuccess is now wired via hook options; capture and invoke it.
    vi.mocked(useClearCart).mockImplementation((opts) => {
      return {
        mutate: vi.fn(() => opts?.mutation?.onSuccess?.(undefined as never, undefined as never, undefined as never)),
        isPending: false,
      } as unknown as ReturnType<typeof useClearCart>;
    });
    renderWithRouter(<CartPage />);
    fireEvent.click(screen.getByText(/Clear all/i));
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Cart cleared" }));
  });

  it("clicking trash icon calls removeItem.mutate with correct cartItemId", () => {
    const mockMutate = vi.fn();
    vi.mocked(useRemoveCartItem).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useRemoveCartItem>);
    renderWithRouter(<CartPage />);
    const trashButtons = document.querySelectorAll("button");
    const trashBtn = Array.from(trashButtons).find(b => b.querySelector("svg") && !b.textContent?.includes("Clear"));
    if (trashBtn) fireEvent.click(trashBtn);
    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({ cartItemId: 100 }));
  });

  it("remove item onError shows destructive toast", () => {
    // mutation.onError is now wired via hook options; capture and invoke it.
    vi.mocked(useRemoveCartItem).mockImplementation((opts) => {
      return {
        mutate: vi.fn(() =>
          opts?.mutation?.onError?.(new Error("fail"), { cartItemId: 100 }, { prev: undefined } as never),
        ),
        isPending: false,
      } as unknown as ReturnType<typeof useRemoveCartItem>;
    });
    renderWithRouter(<CartPage />);
    const trashButtons = document.querySelectorAll("button");
    const trashBtn = Array.from(trashButtons).find(b => b.querySelector("svg") && !b.textContent?.includes("Clear"));
    if (trashBtn) fireEvent.click(trashBtn);
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });

  it("clicking minus button calls updateItem.mutate with decremented quantity", () => {
    const mockMutate = vi.fn();
    vi.mocked(useUpdateCartItem).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useUpdateCartItem>);
    renderWithRouter(<CartPage />);
    const minusBtn = screen.getAllByRole("button").find(b => b.querySelector("svg")
      && b.closest("div.flex.items-center.border"));
    if (minusBtn) fireEvent.click(minusBtn);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ cartItemId: 100, data: { quantity: 1 } }),
    );
  });

  it("clicking plus button calls updateItem.mutate with incremented quantity", () => {
    const mockMutate = vi.fn();
    vi.mocked(useUpdateCartItem).mockReturnValue({ mutate: mockMutate, isPending: false } as ReturnType<typeof useUpdateCartItem>);
    renderWithRouter(<CartPage />);
    const allButtons = screen.getAllByRole("button");
    const plusBtn = allButtons[allButtons.length - 1];
    fireEvent.click(plusBtn);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ cartItemId: 100, data: { quantity: 3 } }),
    );
  });

  it("shows Out of stock label for out-of-stock items", () => {
    vi.mocked(useGetCart).mockReturnValue({ data: mockCartOutOfStock, isLoading: false } as ReturnType<typeof useGetCart>);
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Out of stock/i)).toBeInTheDocument();
  });

  it("renders item image when productImageUrl is set", () => {
    vi.mocked(useGetCart).mockReturnValue({ data: mockCartWithImage, isLoading: false } as ReturnType<typeof useGetCart>);
    renderWithRouter(<CartPage />);
    const img = document.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.src).toContain("example.com");
  });

  it("shows no image placeholder when productImageUrl is null", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText("No img")).toBeInTheDocument();
  });

  it("shows loading state when isLoaded is false", () => {
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: false } as ReturnType<typeof useAuth>);
    const { container } = renderWithRouter(<CartPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows Continue Shopping link", () => {
    renderWithRouter(<CartPage />);
    expect(screen.getByText(/Continue Shopping/i)).toBeInTheDocument();
  });
});
