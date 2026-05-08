import { Link } from "wouter";
import { ArrowRight, ShieldCheck, Truck, Star, Package } from "lucide-react";
import Layout from "@/components/Layout";
import ProductCard from "@/components/ProductCard";
import { useGetFeaturedProducts, useListCategories } from "@workspace/api-client-react";

export default function HomePage() {
  const { data: featuredRaw, isLoading: loadingFeatured } = useGetFeaturedProducts();
  const { data: categoriesRaw, isLoading: loadingCats } = useListCategories();
  const featured = Array.isArray(featuredRaw) ? featuredRaw : [];
  const categories = Array.isArray(categoriesRaw) ? categoriesRaw : [];

  return (
    <Layout>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/5 via-background to-accent/30 py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-accent/30 blur-2xl" />
        </div>
        <div className="max-w-7xl mx-auto relative">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-4">Egypt's Marketplace</p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-foreground leading-tight mb-6">
              Shop Direct From<br />Egyptian Artisans
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              Discover handpicked products from small businesses across Egypt. Authentic craft, trusted sellers, delivered to your door.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20">
                Explore Products <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/track" className="inline-flex items-center gap-2 bg-card border border-border text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-muted transition-colors">
                Track Your Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="bg-card border-y border-border py-6">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
          {[
            { icon: Truck, label: "Nationwide Delivery", sub: "Across all of Egypt" },
            { icon: ShieldCheck, label: "Secure Payments", sub: "Cash, card & Fawry" },
            { icon: Star, label: "Verified Sellers", sub: "Trusted local businesses" },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="flex items-center gap-3 px-4 py-2">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold text-foreground">Shop by Category</h2>
          <Link to="/products" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
            All categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loadingCats ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-square bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.slice(0, 6).map((cat) => (
              <Link key={cat.id} to={`/products?categoryId=${cat.id}`}>
                <div className="group aspect-square bg-gradient-to-br from-accent/60 to-secondary rounded-xl flex flex-col items-center justify-center gap-2 p-3 hover:shadow-md hover:border-primary/20 border border-transparent transition-all cursor-pointer">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="w-12 h-12 object-cover rounded-lg" />
                  ) : (
                    <Package className="w-10 h-10 text-primary/60" />
                  )}
                  <p className="text-xs font-semibold text-foreground text-center leading-tight">{cat.name}</p>
                  {cat.productCount != null && (
                    <p className="text-[10px] text-muted-foreground">{cat.productCount} items</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold text-foreground">Featured Products</h2>
          <Link to="/products" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loadingFeatured ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No products yet. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {featured.map((p) => (
              <ProductCard key={p.id} {...p} imageUrl={p.imageUrl ?? undefined} />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}
