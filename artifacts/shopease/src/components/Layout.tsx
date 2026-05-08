import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth, UserButton, useClerk } from "@clerk/react";
import { useGetMe, useGetCart } from "@workspace/api-client-react";
import { ShoppingCart, Menu, X, Store, LayoutDashboard, Package, ClipboardList, Users, BarChart3, Search } from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function CartBadge() {
  const { isSignedIn } = useAuth();
  const { data: cart } = useGetCart({ query: { enabled: !!isSignedIn } });
  const count = cart?.totalItems ?? 0;
  return (
    <Link to="/cart" className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-muted transition-colors">
      <ShoppingCart className="w-5 h-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function NavUser() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data: me } = useGetMe({ query: { enabled: !!isSignedIn } });

  if (!isLoaded) return <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />;

  if (!isSignedIn) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-md hover:bg-muted">
          Sign In
        </Link>
        <Link to="/sign-up" className="text-sm font-medium bg-primary text-primary-foreground px-4 py-1.5 rounded-md hover:bg-primary/90 transition-colors">
          Sign Up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {me?.role === "seller" && (
        <Link to="/seller" className="hidden md:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          <Store className="w-4 h-4" />
          Dashboard
        </Link>
      )}
      {me?.role === "admin" && (
        <Link to="/admin" className="hidden md:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          <LayoutDashboard className="w-4 h-4" />
          Admin
        </Link>
      )}
      <Link to="/orders" className="hidden md:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
        <ClipboardList className="w-4 h-4" />
        Orders
      </Link>
      <UserButton
        afterSignOutUrl={`${basePath}/`}
        userProfileMode="navigation"
        userProfileUrl={`${basePath}/account`}
      />
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0 mr-2">
            <img src={`${basePath}/logo.svg`} alt="ShopEase" className="w-8 h-8" />
            <span className="text-xl font-bold text-primary tracking-tight hidden sm:block">ShopEase</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 flex-1">
            <Link to="/products" className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${location === "/products" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}>
              Browse
            </Link>
            <Link to="/track" className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${location === "/track" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}>
              Track Order
            </Link>
          </nav>

          <div className="flex items-center gap-2 ml-auto">
            <CartBadge />
            <NavUser />
            <button className="md:hidden p-2 rounded-md hover:bg-muted" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-1">
            <Link to="/products" className="block text-sm font-medium py-2 text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>Browse</Link>
            <Link to="/orders" className="block text-sm font-medium py-2 text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>My Orders</Link>
            <Link to="/track" className="block text-sm font-medium py-2 text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>Track Order</Link>
            <Link to="/seller" className="block text-sm font-medium py-2 text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>Seller Dashboard</Link>
            <Link to="/admin" className="block text-sm font-medium py-2 text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>Admin Panel</Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-card border-t border-border mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <img src={`${basePath}/logo.svg`} alt="ShopEase" className="w-7 h-7" />
                <span className="font-bold text-foreground">ShopEase</span>
              </div>
              <p className="text-sm text-muted-foreground">Empowering Egyptian small businesses to sell online. Authentic products, trusted sellers.</p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3 text-sm">Shop</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/products" className="hover:text-foreground transition-colors">All Products</Link></li>
                <li><Link to="/track" className="hover:text-foreground transition-colors">Track Order</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3 text-sm">Sell</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/seller" className="hover:text-foreground transition-colors">Seller Dashboard</Link></li>
                <li><Link to="/seller/products" className="hover:text-foreground transition-colors">My Products</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-border text-center text-xs text-muted-foreground">
            2024 ShopEase. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
