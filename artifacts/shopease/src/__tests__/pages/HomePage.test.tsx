import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithRouter } from "../helpers/renderWithRouter";
import HomePage from "@/pages/HomePage";

vi.mock("@workspace/api-client-react", () => ({
  useGetFeaturedProducts: vi.fn(() => ({ data: [], isLoading: false })),
  useListCategories: vi.fn(() => ({ data: [], isLoading: false })),
  useAddToCart: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

vi.mock("@/components/ProductCard", () => ({
  default: ({ name }: { name: string }) => (
    <div data-testid="product-card">{name}</div>
  ),
}));

import {
  useGetFeaturedProducts,
  useListCategories,
} from "@workspace/api-client-react";

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(useGetFeaturedProducts).mockReturnValue({ data: [], isLoading: false } as ReturnType<typeof useGetFeaturedProducts>);
    vi.mocked(useListCategories).mockReturnValue({ data: [], isLoading: false } as ReturnType<typeof useListCategories>);
  });

  it("renders hero section with heading", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Shop Direct From/i)).toBeInTheDocument();
  });

  it("renders value proposition icons section", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Nationwide Delivery/i)).toBeInTheDocument();
    expect(screen.getByText(/Secure Payments/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Sellers/i)).toBeInTheDocument();
  });

  it("renders categories section heading", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Shop by Category/i)).toBeInTheDocument();
  });

  it("renders featured products section heading", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Featured Products/i)).toBeInTheDocument();
  });

  it("shows loading skeletons while categories load", () => {
    vi.mocked(useListCategories).mockReturnValue({ data: [], isLoading: true } as ReturnType<typeof useListCategories>);
    const { container } = renderWithRouter(<HomePage />);
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders category links when categories are loaded", () => {
    vi.mocked(useListCategories).mockReturnValue({
      data: [
        { id: 1, name: "Electronics", slug: "electronics", imageUrl: null, productCount: 5 },
      ],
      isLoading: false,
    } as ReturnType<typeof useListCategories>);
    renderWithRouter(<HomePage />);
    expect(screen.getByText("Electronics")).toBeInTheDocument();
  });

  it("renders featured products when loaded", () => {
    vi.mocked(useGetFeaturedProducts).mockReturnValue({
      data: [
        {
          id: 1, name: "Featured Widget", description: "Nice", price: 49.99,
          stockQuantity: 10, imageUrl: null, images: [], averageRating: 4.5,
          reviewCount: 10, categoryId: 1, categoryName: "Electronics",
          sellerId: "s1", sellerName: "Seller", isActive: true, createdAt: new Date(),
        },
      ],
      isLoading: false,
    } as ReturnType<typeof useGetFeaturedProducts>);
    renderWithRouter(<HomePage />);
    expect(screen.getByText("Featured Widget")).toBeInTheDocument();
  });

  it("renders explore products link", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Explore Products/i)).toBeInTheDocument();
  });

  it("renders track order link", () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText(/Track Your Order/i)).toBeInTheDocument();
  });
});
