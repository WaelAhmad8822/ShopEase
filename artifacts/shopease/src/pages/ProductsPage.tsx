import { useState, useEffect } from "react";
import { useSearch, useLocation } from "wouter";
import { Search, SlidersHorizontal, X, ChevronDown } from "lucide-react";
import Layout from "@/components/Layout";
import ProductCard from "@/components/ProductCard";
import { useListProducts, useListCategories } from "@workspace/api-client-react";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export default function ProductsPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);

  const [searchVal, setSearchVal] = useState(params.get("search") ?? "");
  const [categoryId, setCategoryId] = useState(params.get("categoryId") ?? "");
  const [minPrice, setMinPrice] = useState(params.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") ?? "");
  const [sortBy, setSortBy] = useState(params.get("sortBy") ?? "newest");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const { data: categoriesRaw } = useListCategories();
  const categories = Array.isArray(categoriesRaw) ? categoriesRaw : [];
  const { data, isLoading } = useListProducts({
    ...(searchVal && { search: searchVal }),
    ...(categoryId && { categoryId: parseInt(categoryId) }),
    ...(minPrice && { minPrice: parseFloat(minPrice) }),
    ...(maxPrice && { maxPrice: parseFloat(maxPrice) }),
    sortBy: sortBy as "newest" | "price_asc" | "price_desc" | "rating",
    page,
    limit: 20,
  });

  const products = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  function clearFilters() {
    setSearchVal("");
    setCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("newest");
    setPage(1);
  }

  const hasFilters = searchVal || categoryId || minPrice || maxPrice || sortBy !== "newest";

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
          <h1 className="text-2xl font-serif font-bold text-foreground flex-1">All Products</h1>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchVal}
                onChange={(e) => { setSearchVal(e.target.value); setPage(1); }}
                placeholder="Search products..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-1.5 text-sm font-medium px-3 py-2 border border-border rounded-lg bg-card hover:bg-muted transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="appearance-none text-sm bg-card border border-border rounded-lg px-3 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
              >
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="bg-card border border-border rounded-xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Category</label>
              <select
                value={categoryId}
                onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
                className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">All categories</option>
                {categories.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Min Price (EGP)</label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                placeholder="0"
                className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Max Price (EGP)</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                placeholder="Any"
                className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        )}

        {/* Active filters */}
        {hasFilters && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-xs text-muted-foreground">Active filters:</span>
            {searchVal && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">"{searchVal}" <button onClick={() => setSearchVal("")}><X className="w-3 h-3" /></button></span>}
            {categoryId && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">{categories.find(c => String(c.id) === categoryId)?.name ?? "Category"} <button onClick={() => setCategoryId("")}><X className="w-3 h-3" /></button></span>}
            <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground underline ml-1">Clear all</button>
          </div>
        )}

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }).map((_, i) => <div key={i} className="aspect-[3/4] bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Search className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground">No products found. Try adjusting your filters.</p>
            {hasFilters && <button onClick={clearFilters} className="mt-3 text-sm text-primary hover:underline">Clear filters</button>}
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-4">{data?.total ?? 0} products found</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {products.map((p) => <ProductCard key={p.id} {...p} imageUrl={p.imageUrl ?? undefined} />)}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-10">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted transition-colors">Prev</button>
                <span className="px-4 py-2 text-sm text-muted-foreground">{page} / {totalPages}</span>
                <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted transition-colors">Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
