import { Link } from "wouter";
import { Trash2, ShoppingCart, Minus, Plus, ArrowRight } from "lucide-react";
import Layout from "@/components/Layout";
import {
  useGetCart,
  useUpdateCartItem,
  useRemoveCartItem,
  useClearCart,
  getGetCartQueryKey,
  type Cart,
} from "@workspace/api-client-react";
import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function recomputeTotals(cart: Cart): Cart {
  const items = cart.items.map((it) => ({ ...it, subtotal: it.price * it.quantity }));
  return {
    ...cart,
    items,
    totalItems: items.reduce((sum, it) => sum + it.quantity, 0),
    totalPrice: items.reduce((sum, it) => sum + it.subtotal, 0),
  };
}

export default function CartPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data: cart, isLoading } = useGetCart({ query: { enabled: !!isSignedIn } });
  const qc = useQueryClient();
  const cartKey = getGetCartQueryKey();
  const { toast } = useToast();

  // Shared optimistic-update helpers: snapshot cart, apply change immediately,
  // roll back on error, then refetch on settle to reconcile with the server.
  async function snapshotCart(): Promise<Cart | undefined> {
    await qc.cancelQueries({ queryKey: cartKey });
    return qc.getQueryData<Cart>(cartKey);
  }
  function rollback(prev: Cart | undefined) {
    qc.setQueryData(cartKey, prev);
  }
  function refetch() {
    qc.invalidateQueries({ queryKey: cartKey });
  }

  const updateItem = useUpdateCartItem({
    mutation: {
      onMutate: async ({ cartItemId, data }) => {
        const prev = await snapshotCart();
        if (prev) {
          qc.setQueryData<Cart>(
            cartKey,
            recomputeTotals({
              ...prev,
              items: prev.items.map((it) =>
                it.id === cartItemId ? { ...it, quantity: data.quantity } : it,
              ),
            }),
          );
        }
        return { prev };
      },
      onError: (_e, _v, ctx) => {
        rollback(ctx?.prev);
        toast({ title: "Error", description: "Could not update quantity", variant: "destructive" });
      },
      onSettled: refetch,
    },
  });

  const removeItem = useRemoveCartItem({
    mutation: {
      onMutate: async ({ cartItemId }) => {
        const prev = await snapshotCart();
        if (prev) {
          qc.setQueryData<Cart>(
            cartKey,
            recomputeTotals({ ...prev, items: prev.items.filter((it) => it.id !== cartItemId) }),
          );
        }
        return { prev };
      },
      onError: (_e, _v, ctx) => {
        rollback(ctx?.prev);
        toast({ title: "Error", description: "Could not remove item", variant: "destructive" });
      },
      onSettled: refetch,
    },
  });

  const clearCart = useClearCart({
    mutation: {
      onMutate: async () => {
        const prev = await snapshotCart();
        if (prev) {
          qc.setQueryData<Cart>(cartKey, { ...prev, items: [], totalItems: 0, totalPrice: 0 });
        }
        return { prev };
      },
      onSuccess: () => toast({ title: "Cart cleared" }),
      onError: (_e, _v, ctx) => {
        rollback(ctx?.prev);
        toast({ title: "Error", description: "Could not clear cart", variant: "destructive" });
      },
      onSettled: refetch,
    },
  });

  if (!isLoaded || isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}
        </div>
      </Layout>
    );
  }

  if (!isSignedIn) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-2">Your Cart</h2>
          <p className="text-muted-foreground mb-6">Sign in to view your cart</p>
          <Link to="/sign-in" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors">
            Sign In
          </Link>
        </div>
      </Layout>
    );
  }

  if (!cart?.items?.length) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-2">Your cart is empty</h2>
          <p className="text-muted-foreground mb-6">Start shopping to add items</p>
          <Link to="/products" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors">
            Browse Products
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-serif font-bold text-foreground">Shopping Cart ({cart.totalItems} items)</h1>
          <button
            onClick={() => clearCart.mutate(undefined)}
            className="text-sm text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-4 h-4" /> Clear all
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Items */}
          <div className="lg:col-span-2 space-y-3">
            {cart.items.map((item) => (
              <div key={item.id} className="flex gap-4 bg-card border border-border rounded-xl p-4">
                <Link to={`/products/${item.productId}`} className="w-20 h-20 rounded-lg bg-muted overflow-hidden shrink-0">
                  {item.productImageUrl ? (
                    <img src={item.productImageUrl} alt={item.productName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-secondary text-muted-foreground/30 text-xs">No img</div>
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/products/${item.productId}`} className="text-sm font-semibold text-foreground hover:text-primary line-clamp-2">{item.productName}</Link>
                  <p className="text-sm font-bold text-foreground mt-1">EGP {item.price.toLocaleString()}</p>
                  {!item.inStock && <p className="text-xs text-destructive mt-0.5">Out of stock</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={() => removeItem.mutate({ cartItemId: item.id })}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="flex items-center border border-border rounded-lg">
                    <button
                      onClick={() => item.quantity > 1 && updateItem.mutate({ cartItemId: item.id, data: { quantity: item.quantity - 1 } })}
                      disabled={item.quantity <= 1}
                      className="px-2 py-1 hover:bg-muted rounded-l-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    ><Minus className="w-3 h-3" /></button>
                    <span className="px-3 py-1 text-sm font-semibold min-w-[2rem] text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateItem.mutate({ cartItemId: item.id, data: { quantity: item.quantity + 1 } })}
                      className="px-2 py-1 hover:bg-muted rounded-r-lg transition-colors"
                    ><Plus className="w-3 h-3" /></button>
                  </div>
                  <p className="text-sm font-bold text-primary">EGP {item.subtotal.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div>
            <div className="bg-card border border-border rounded-xl p-5 sticky top-24">
              <h2 className="text-lg font-semibold text-foreground mb-4">Order Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal ({cart.totalItems} items)</span>
                  <span>EGP {cart.totalPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery fee</span>
                  <span>EGP 30</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between font-bold text-foreground text-base">
                  <span>Total</span>
                  <span>EGP {(cart.totalPrice + 30).toLocaleString()}</span>
                </div>
              </div>
              <Link
                to="/checkout"
                className="mt-5 w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 px-6 rounded-lg font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/products" className="mt-3 w-full flex items-center justify-center text-sm text-muted-foreground hover:text-foreground transition-colors">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
