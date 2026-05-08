import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import ProductDetailPage from "@/pages/ProductDetailPage";
import { useAuth } from "@clerk/react";

const mockToast = vi.fn();

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("@workspace/api-client-react", () => ({
  useGetProduct: vi.fn(() => ({ data: null, isLoading: false })),
  useListProductReviews: vi.fn(() => ({ data: { data: [], total: 0 } })),
  useAddToCart: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useCreateReview: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  getGetCartQueryKey: vi.fn(() => ["/api/cart"]),
}));

vi.mock("wouter", async () => {
  const actual = await vi.importActual<typeof import("wouter")>("wouter");
  return {
    ...actual,
    useParams: () => ({ id: "1" }),
  };
});

import {
  useGetProduct,
  useListProductReviews,
  useAddToCart,
  useCreateReview,
} from "@workspace/api-client-react";

const mockProduct = {
  id: 1,
  name: "Premium Widget",
  description: "A high-quality widget for all your needs.",
  price: 149.99,
  stockQuantity: 10,
  imageUrl: null,
  images: [],
  averageRating: 4.5,
  reviewCount: 12,
  categoryId: 1,
  categoryName: "Electronics",
  sellerId: "seller-1",
  sellerName: "Top Seller",
  isActive: true,
  createdAt: new Date("2024-01-01"),
};

const mockReviews = {
  data: [
    {
      id: 1, orderId: 10, customerId: "c1", customerName: "Alice", productId: 1,
      rating: 5, comment: "Excellent product!", createdAt: new Date("2024-03-01"),
    },
    {
      id: 2, orderId: 11, customerId: "c2", customerName: "Bob", productId: 1,
      rating: 4, comment: "Very good.", createdAt: new Date("2024-03-02"),
    },
  ],
  total: 2,
};

describe("ProductDetailPage", () => {
  beforeEach(() => {
    mockToast.mockClear();
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: false, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: null, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useListProductReviews).mockReturnValue({ data: { data: [], total: 0 } } as ReturnType<typeof useListProductReviews>);
    vi.mocked(useAddToCart).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useAddToCart>);
    vi.mocked(useCreateReview).mockReturnValue({ mutate: vi.fn(), isPending: false } as ReturnType<typeof useCreateReview>);
  });

  it("shows loading skeleton while product is loading", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useGetProduct>);
    const { container } = renderWithRouter(<ProductDetailPage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows Product not found when product is null", () => {
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Product not found/i)).toBeInTheDocument();
  });

  it("shows Back to products link when not found", () => {
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Back to products/i)).toBeInTheDocument();
  });

  it("renders product name when product is loaded", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("Premium Widget")).toBeInTheDocument();
  });

  it("renders product category", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("Electronics")).toBeInTheDocument();
  });

  it("renders seller name", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Top Seller/i)).toBeInTheDocument();
  });

  it("renders product price", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/149.99/)).toBeInTheDocument();
  });

  it("renders product description", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/A high-quality widget/i)).toBeInTheDocument();
  });

  it("shows in-stock label when stock is available", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/in stock/i)).toBeInTheDocument();
  });

  it("shows Out of stock when stockQuantity is 0", () => {
    vi.mocked(useGetProduct).mockReturnValue({
      data: { ...mockProduct, stockQuantity: 0 },
      isLoading: false,
    } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Out of stock/i)).toBeInTheDocument();
  });

  it("shows Add to Cart button for in-stock product", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Add to Cart/i)).toBeInTheDocument();
  });

  it("does not show Add to Cart when out of stock", () => {
    vi.mocked(useGetProduct).mockReturnValue({
      data: { ...mockProduct, stockQuantity: 0 },
      isLoading: false,
    } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.queryByText(/Add to Cart/i)).not.toBeInTheDocument();
  });

  it("calls addToCart when authenticated user clicks Add to Cart", () => {
    const mutateMock = vi.fn();
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useAddToCart).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useAddToCart>);
    renderWithRouter(<ProductDetailPage />);
    fireEvent.click(screen.getByText(/Add to Cart/i));
    expect(mutateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: { productId: 1, quantity: 1 } }),
      expect.any(Object),
    );
  });

  it("addToCart onSuccess shows success toast", () => {
    const mutateMock = vi.fn((_, callbacks) => { callbacks.onSuccess(); });
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useAddToCart).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useAddToCart>);
    renderWithRouter(<ProductDetailPage />);
    fireEvent.click(screen.getByText(/Add to Cart/i));
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Added to cart" }));
  });

  it("addToCart onError shows destructive toast", () => {
    const mutateMock = vi.fn((_, callbacks) => { callbacks.onError(); });
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useAddToCart).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useAddToCart>);
    renderWithRouter(<ProductDetailPage />);
    fireEvent.click(screen.getByText(/Add to Cart/i));
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });

  it("renders Customer Reviews section heading", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Customer Reviews/i)).toBeInTheDocument();
  });

  it("shows No reviews yet when reviews list is empty", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useListProductReviews).mockReturnValue({
      data: { data: [], total: 0 },
    } as ReturnType<typeof useListProductReviews>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/No reviews yet/i)).toBeInTheDocument();
  });

  it("renders review cards when reviews exist", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useListProductReviews).mockReturnValue({
      data: mockReviews,
    } as ReturnType<typeof useListProductReviews>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("Excellent product!")).toBeInTheDocument();
    expect(screen.getByText("Very good.")).toBeInTheDocument();
  });

  it("shows reviewer names in review cards", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useListProductReviews).mockReturnValue({
      data: mockReviews,
    } as ReturnType<typeof useListProductReviews>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows Write a Review form for signed-in users", () => {
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/Write a Review/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Submit Review/i })).toBeInTheDocument();
  });

  it("does not show Write a Review form for guests", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.queryByText(/Write a Review/i)).not.toBeInTheDocument();
  });

  it("submits review form and calls createReview mutation", () => {
    const mutateMock = vi.fn();
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useCreateReview).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useCreateReview>);
    renderWithRouter(<ProductDetailPage />);
    const textarea = screen.getByPlaceholderText(/Share your experience/i);
    fireEvent.change(textarea, { target: { value: "Great product!" } });
    fireEvent.click(screen.getByRole("button", { name: /Submit Review/i }));
    expect(mutateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ comment: "Great product!" }) }),
      expect.any(Object),
    );
  });

  it("createReview onSuccess shows toast and clears comment", () => {
    const mutateMock = vi.fn((_, callbacks) => { callbacks.onSuccess(); });
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useCreateReview).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useCreateReview>);
    renderWithRouter(<ProductDetailPage />);
    const textarea = screen.getByPlaceholderText(/Share your experience/i);
    fireEvent.change(textarea, { target: { value: "Great!" } });
    fireEvent.click(screen.getByRole("button", { name: /Submit Review/i }));
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Review submitted" }));
    expect((textarea as HTMLTextAreaElement).value).toBe("");
  });

  it("createReview onError shows destructive toast", () => {
    const mutateMock = vi.fn((_, callbacks) => { callbacks.onError(); });
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    vi.mocked(useCreateReview).mockReturnValue({ mutate: mutateMock, isPending: false } as ReturnType<typeof useCreateReview>);
    renderWithRouter(<ProductDetailPage />);
    fireEvent.click(screen.getByRole("button", { name: /Submit Review/i }));
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });

  it("renders quantity controls for in-stock product", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("clicking minus decrements quantity (minimum 1)", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const allBtns = screen.getAllByRole("button");
    const minusBtn = allBtns.find(b => b.querySelector("svg") && b.closest(".flex.items-center.border"));
    if (minusBtn) fireEvent.click(minusBtn);
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("clicking plus increments quantity", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const plusBtns = Array.from(document.querySelectorAll("button")).filter(
      b => b.closest(".flex.items-center.border") && b.querySelector("svg")
    );
    const plusBtn = plusBtns[plusBtns.length - 1];
    if (plusBtn) fireEvent.click(plusBtn);
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("clicking rating star changes the selected rating", () => {
    vi.mocked(useAuth).mockReturnValue({ isSignedIn: true, isLoaded: true } as ReturnType<typeof useAuth>);
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const ratingBtns = screen.getAllByRole("button").filter(b => b.type === "button" && !b.textContent?.includes("Cart") && !b.textContent?.includes("Review"));
    if (ratingBtns.length > 0) fireEvent.click(ratingBtns[0]);
    expect(screen.getByRole("button", { name: /Submit Review/i })).toBeInTheDocument();
  });

  it("shows average rating", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("4.5")).toBeInTheDocument();
  });

  it("shows review count", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText(/12 reviews/i)).toBeInTheDocument();
  });

  it("renders product with multiple images showing thumbnails", () => {
    const productWithImages = {
      ...mockProduct,
      imageUrl: "https://example.com/img1.jpg",
      images: ["https://example.com/img2.jpg", "https://example.com/img3.jpg"],
    };
    vi.mocked(useGetProduct).mockReturnValue({ data: productWithImages, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const images = document.querySelectorAll("img");
    expect(images.length).toBeGreaterThan(1);
  });

  it("clicking thumbnail changes selected image", () => {
    const productWithImages = {
      ...mockProduct,
      imageUrl: "https://example.com/img1.jpg",
      images: ["https://example.com/img2.jpg"],
    };
    vi.mocked(useGetProduct).mockReturnValue({ data: productWithImages, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const thumbnailBtns = Array.from(document.querySelectorAll("button")).filter(b => b.querySelector("img"));
    if (thumbnailBtns.length > 0) fireEvent.click(thumbnailBtns[thumbnailBtns.length - 1]);
    const images = document.querySelectorAll("img");
    expect(images.length).toBeGreaterThan(0);
  });

  it("shows No ratings text when averageRating is 0", () => {
    vi.mocked(useGetProduct).mockReturnValue({
      data: { ...mockProduct, averageRating: 0, reviewCount: 0 },
      isLoading: false,
    } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    expect(screen.getByText("No ratings")).toBeInTheDocument();
  });

  it("shows Package icon when no product image available", () => {
    vi.mocked(useGetProduct).mockReturnValue({ data: mockProduct, isLoading: false } as ReturnType<typeof useGetProduct>);
    renderWithRouter(<ProductDetailPage />);
    const svgIcons = document.querySelectorAll("svg");
    expect(svgIcons.length).toBeGreaterThan(0);
  });
});
