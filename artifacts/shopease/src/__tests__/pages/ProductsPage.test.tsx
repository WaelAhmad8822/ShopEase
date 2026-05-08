import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, render, fireEvent } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import ProductsPage from "@/pages/ProductsPage";

vi.mock("@workspace/api-client-react", () => ({
  useListProducts: vi.fn(() => ({ data: { data: [], total: 0, totalPages: 1 }, isLoading: false })),
  useListCategories: vi.fn(() => ({ data: [] })),
}));

vi.mock("@/components/ProductCard", () => ({
  default: ({ id, name }: { id: number; name: string }) => (
    <div data-testid="product-card">{name}</div>
  ),
}));

import { useListProducts, useListCategories } from "@workspace/api-client-react";

const mockProducts = [
  { id: 1, name: "Widget A", description: "D", price: 49.99, stockQuantity: 5,
    imageUrl: null, images: [], averageRating: 4, reviewCount: 2,
    categoryId: 1, categoryName: "Electronics", sellerId: "s1", sellerName: "Seller",
    isActive: true, createdAt: new Date() },
  { id: 2, name: "Widget B", description: "D", price: 99.99, stockQuantity: 3,
    imageUrl: null, images: [], averageRating: 5, reviewCount: 7,
    categoryId: 1, categoryName: "Electronics", sellerId: "s1", sellerName: "Seller",
    isActive: true, createdAt: new Date() },
];

const mockCategories = [
  { id: 1, name: "Electronics" },
  { id: 2, name: "Clothing" },
];

function renderPage(search = "") {
  const { hook } = memoryLocation({ path: `/products${search}`, static: true });
  return render(<Router hook={hook}><ProductsPage /></Router>);
}

describe("ProductsPage", () => {
  beforeEach(() => {
    vi.mocked(useListCategories).mockReturnValue({ data: [] } as ReturnType<typeof useListCategories>);
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: mockProducts, total: 2, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
  });

  it("renders All Products heading", () => {
    renderPage();
    expect(screen.getByText(/All Products/i)).toBeInTheDocument();
  });

  it("renders product cards for each product", () => {
    renderPage();
    expect(screen.getAllByTestId("product-card")).toHaveLength(2);
    expect(screen.getByText("Widget A")).toBeInTheDocument();
    expect(screen.getByText("Widget B")).toBeInTheDocument();
  });

  it("shows loading state while products load", () => {
    vi.mocked(useListProducts).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useListProducts>);
    const { container } = renderPage();
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows empty state when no products found", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: [], total: 0, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    renderPage();
    expect(screen.getByText(/No products found/i)).toBeInTheDocument();
  });

  it("renders search input", () => {
    renderPage();
    expect(screen.getByPlaceholderText(/Search products/i)).toBeInTheDocument();
  });

  it("shows filter toggle button", () => {
    renderPage();
    expect(screen.getByText(/Filters/i)).toBeInTheDocument();
  });

  it("renders sort options", () => {
    renderPage();
    expect(screen.getByText("Newest")).toBeInTheDocument();
  });

  it("shows Clear all link when categoryId param is pre-set in URL", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: [], total: 0, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    const { hook } = memoryLocation({ path: "/products?categoryId=1", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    expect(screen.getByText(/Clear all/i)).toBeInTheDocument();
  });

  it("reads initial search param from URL and applies it to hook call", () => {
    vi.mocked(useListProducts).mockClear();
    const { hook } = memoryLocation({ path: "/products?search=laptop", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    const callArgs = vi.mocked(useListProducts).mock.calls;
    expect(callArgs.length).toBeGreaterThan(0);
    const lastCall = callArgs[callArgs.length - 1][0] as { search?: string };
    expect(lastCall?.search).toBe("laptop");
  });

  it("reads initial categoryId param from URL and applies it to hook call", () => {
    vi.mocked(useListProducts).mockClear();
    const { hook } = memoryLocation({ path: "/products?categoryId=5", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    const callArgs = vi.mocked(useListProducts).mock.calls;
    expect(callArgs.length).toBeGreaterThan(0);
    const lastCall = callArgs[callArgs.length - 1][0] as { categoryId?: number };
    expect(lastCall?.categoryId).toBe(5);
  });

  it("reads initial sortBy param from URL and applies it to hook call", () => {
    vi.mocked(useListProducts).mockClear();
    const { hook } = memoryLocation({ path: "/products?sortBy=price_asc", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    const callArgs = vi.mocked(useListProducts).mock.calls;
    expect(callArgs.length).toBeGreaterThan(0);
    const lastCall = callArgs[callArgs.length - 1][0] as { sortBy?: string };
    expect(lastCall?.sortBy).toBe("price_asc");
  });

  it("changing search input re-invokes useListProducts with updated search param", () => {
    vi.mocked(useListProducts).mockClear();
    renderPage();
    const input = screen.getByPlaceholderText(/Search products/i);
    fireEvent.change(input, { target: { value: "widget" } });
    const callArgs = vi.mocked(useListProducts).mock.calls;
    const lastCall = callArgs[callArgs.length - 1][0] as { search?: string };
    expect(lastCall?.search).toBe("widget");
  });

  it("changing sort dropdown re-invokes useListProducts with updated sortBy param", () => {
    vi.mocked(useListProducts).mockClear();
    renderPage();
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "price_desc" } });
    const callArgs = vi.mocked(useListProducts).mock.calls;
    const lastCall = callArgs[callArgs.length - 1][0] as { sortBy?: string };
    expect(lastCall?.sortBy).toBe("price_desc");
  });

  it("clicking Clear all resets filters and passes default params to hook", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: [], total: 0, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    vi.mocked(useListProducts).mockClear();
    const { hook } = memoryLocation({ path: "/products?categoryId=3", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    const clearBtn = screen.getByText(/Clear all/i);
    fireEvent.click(clearBtn);
    const callArgs = vi.mocked(useListProducts).mock.calls;
    const lastCall = callArgs[callArgs.length - 1][0] as { categoryId?: number; sortBy?: string };
    expect(lastCall?.categoryId).toBeUndefined();
    expect(lastCall?.sortBy).toBe("newest");
  });

  it("displays product count from total returned by hook", () => {
    renderPage();
    expect(screen.getByText(/2 products found/i)).toBeInTheDocument();
  });

  it("clicking Filters button reveals the filter panel", () => {
    renderPage();
    const filtersBtn = screen.getByRole("button", { name: /Filters/i });
    fireEvent.click(filtersBtn);
    expect(screen.getByText(/Category/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("0")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Any")).toBeInTheDocument();
  });

  it("clicking Filters button twice hides the filter panel", () => {
    renderPage();
    const filtersBtn = screen.getByRole("button", { name: /Filters/i });
    fireEvent.click(filtersBtn);
    fireEvent.click(filtersBtn);
    expect(screen.queryByPlaceholderText("0")).not.toBeInTheDocument();
  });

  it("filter panel shows category options when categories are available", () => {
    vi.mocked(useListCategories).mockReturnValue({ data: mockCategories } as ReturnType<typeof useListCategories>);
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Filters/i }));
    expect(screen.getByText("Electronics")).toBeInTheDocument();
    expect(screen.getByText("Clothing")).toBeInTheDocument();
  });

  it("changing min price in filter panel updates hook call", () => {
    vi.mocked(useListProducts).mockClear();
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Filters/i }));
    const minInput = screen.getByPlaceholderText("0");
    fireEvent.change(minInput, { target: { value: "50" } });
    const calls = vi.mocked(useListProducts).mock.calls;
    const lastCall = calls[calls.length - 1][0] as { minPrice?: number };
    expect(lastCall?.minPrice).toBe(50);
  });

  it("changing max price in filter panel updates hook call", () => {
    vi.mocked(useListProducts).mockClear();
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Filters/i }));
    const maxInput = screen.getByPlaceholderText("Any");
    fireEvent.change(maxInput, { target: { value: "200" } });
    const calls = vi.mocked(useListProducts).mock.calls;
    const lastCall = calls[calls.length - 1][0] as { maxPrice?: number };
    expect(lastCall?.maxPrice).toBe(200);
  });

  it("shows active filter tag for search term", () => {
    const { hook } = memoryLocation({ path: "/products?search=widget", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    expect(screen.getByText(/"widget"/i)).toBeInTheDocument();
  });

  it("clicking X on active search filter tag removes the active filter label", () => {
    const { hook } = memoryLocation({ path: "/products?search=widget", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    expect(screen.getByText(/"widget"/i)).toBeInTheDocument();
    const xButton = document.querySelector(".bg-primary\\/10 button") as HTMLButtonElement;
    if (xButton) fireEvent.click(xButton);
    expect(screen.queryByText(/"widget"/i)).not.toBeInTheDocument();
  });

  it("shows Clear filters link in empty state when filters are active", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: [], total: 0, totalPages: 1 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    const { hook } = memoryLocation({ path: "/products?search=xyz", static: true });
    render(<Router hook={hook}><ProductsPage /></Router>);
    expect(screen.getByText(/Clear filters/i)).toBeInTheDocument();
  });

  it("renders pagination when totalPages > 1", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: mockProducts, total: 50, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    renderPage();
    expect(screen.getByRole("button", { name: /Prev/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next/i })).toBeInTheDocument();
  });

  it("Prev pagination button is disabled on first page", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: mockProducts, total: 50, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    renderPage();
    expect(screen.getByRole("button", { name: /Prev/i })).toBeDisabled();
  });

  it("clicking Next pagination button updates page indicator", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: mockProducts, total: 50, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    expect(screen.getByText(/2 \/ 3/)).toBeInTheDocument();
  });

  it("Next pagination button is disabled on last page", () => {
    vi.mocked(useListProducts).mockReturnValue({
      data: { data: mockProducts, total: 50, totalPages: 3 },
      isLoading: false,
    } as ReturnType<typeof useListProducts>);
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    expect(screen.getByRole("button", { name: /Next/i })).toBeDisabled();
  });

  it("category filter change in panel updates hook call", () => {
    vi.mocked(useListCategories).mockReturnValue({ data: mockCategories } as ReturnType<typeof useListCategories>);
    vi.mocked(useListProducts).mockClear();
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Filters/i }));
    const allComboboxes = screen.getAllByRole("combobox");
    const categorySelect = allComboboxes[1];
    fireEvent.change(categorySelect, { target: { value: "2" } });
    const calls = vi.mocked(useListProducts).mock.calls;
    const lastCall = calls[calls.length - 1][0] as { categoryId?: number };
    expect(lastCall?.categoryId).toBe(2);
  });
});
