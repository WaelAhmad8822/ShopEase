import { Link } from "wouter";
import { Star, ShoppingCart, Package } from "lucide-react";
import { useAuth } from "@clerk/react";
import { useAddToCart } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface ProductCardProps {
  id: number;
  name: string;
  price: number;
  imageUrl?: string | null;
  averageRating: number;
  reviewCount: number;
  categoryName?: string;
  sellerName?: string;
  stockQuantity: number;
}

export default function ProductCard({
  id, name, price, imageUrl, averageRating, reviewCount, categoryName, sellerName, stockQuantity,
}: ProductCardProps) {
  const { isSignedIn } = useAuth();
  const addToCart = useAddToCart();
  const { toast } = useToast();

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      window.location.href = `${import.meta.env.BASE_URL}sign-in`;
      return;
    }
    addToCart.mutate(
      { data: { productId: id, quantity: 1 } },
      {
        onSuccess: () => toast({ title: "Added to cart", description: name }),
        onError: () => toast({ title: "Error", description: "Could not add to cart", variant: "destructive" }),
      },
    );
  }

  return (
    <Link to={`/products/${id}`}>
      <div className="group bg-card border border-border rounded-xl overflow-hidden hover:shadow-md hover:border-primary/30 transition-all duration-200 flex flex-col h-full">
        <div className="aspect-square bg-muted relative overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-secondary">
              <Package className="w-12 h-12 text-muted-foreground/40" />
            </div>
          )}
          {stockQuantity === 0 && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <span className="text-xs font-semibold text-muted-foreground bg-background/90 px-2 py-1 rounded">Out of Stock</span>
            </div>
          )}
        </div>

        <div className="p-3 flex flex-col gap-1 flex-1">
          {categoryName && (
            <span className="text-[11px] font-medium text-primary uppercase tracking-wide">{categoryName}</span>
          )}
          <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">{name}</h3>
          {sellerName && (
            <p className="text-[11px] text-muted-foreground">by {sellerName}</p>
          )}

          <div className="flex items-center gap-1 mt-0.5">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="text-xs font-medium text-foreground">{averageRating > 0 ? averageRating.toFixed(1) : "New"}</span>
            {reviewCount > 0 && <span className="text-[11px] text-muted-foreground">({reviewCount})</span>}
          </div>

          <div className="flex items-center justify-between mt-auto pt-2">
            <span className="text-base font-bold text-foreground">EGP {price.toLocaleString()}</span>
            <button
              onClick={handleAddToCart}
              disabled={stockQuantity === 0 || addToCart.isPending}
              className="flex items-center gap-1 text-xs font-medium bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
