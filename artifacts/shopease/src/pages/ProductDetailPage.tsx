import { useState } from "react";
import { useParams, Link } from "wouter";
import { Star, ShoppingCart, Package, ChevronLeft, Minus, Plus } from "lucide-react";
import Layout from "@/components/Layout";
import { useGetProduct, useAddToCart, useListProductReviews, useCreateReview, getGetCartQueryKey, type Cart } from "@workspace/api-client-react";
import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const productId = parseInt(id);
  const { isSignedIn } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: product, isLoading } = useGetProduct(productId);
  const { data: reviews } = useListProductReviews(productId, { params: { page: 1 } });
  const addToCart = useAddToCart({
    mutation: {
      // The API returns the updated cart — write it directly to the cache so
      // the header badge and Cart page reflect the new totals instantly,
      // without waiting for a separate refetch.
      onSuccess: (updatedCart) => {
        qc.setQueryData<Cart>(getGetCartQueryKey(), updatedCart);
      },
    },
  });
  const createReview = useCreateReview();

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-2 gap-10">
          <div className="aspect-square bg-muted rounded-xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 bg-muted rounded animate-pulse" />
            <div className="h-5 bg-muted rounded animate-pulse w-2/3" />
            <div className="h-10 bg-muted rounded animate-pulse w-1/3" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground">Product not found.</p>
          <Link to="/products" className="mt-4 inline-block text-primary hover:underline">Back to products</Link>
        </div>
      </Layout>
    );
  }

  const images = [product.imageUrl, ...(product.images as string[] ?? [])].filter(Boolean) as string[];

  function handleAddToCart() {
    if (!isSignedIn) { window.location.href = `${import.meta.env.BASE_URL}sign-in`; return; }
    addToCart.mutate(
      { data: { productId, quantity } },
      {
        onSuccess: () => toast({ title: "Added to cart", description: `${quantity}x ${product!.name}` }),
        onError: () => toast({ title: "Error", description: "Could not add to cart", variant: "destructive" }),
      },
    );
  }

  function handleReview(e: React.FormEvent) {
    e.preventDefault();
    createReview.mutate(
      { productId, data: { rating, comment } },
      {
        onSuccess: () => { toast({ title: "Review submitted" }); setComment(""); setRating(5); },
        onError: () => toast({ title: "Error", description: "Could not submit review", variant: "destructive" }),
      },
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Link to="/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ChevronLeft className="w-4 h-4" /> Back to products
        </Link>

        <div className="grid md:grid-cols-2 gap-10 mb-16">
          {/* Images */}
          <div>
            <div className="aspect-square rounded-xl overflow-hidden bg-muted mb-3">
              {images[selectedImage] ? (
                <img src={images[selectedImage]} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><Package className="w-20 h-20 text-muted-foreground/30" /></div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setSelectedImage(i)} className={`w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors ${i === selectedImage ? "border-primary" : "border-transparent"}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-4">
            <div>
              {product.categoryName && <p className="text-sm font-medium text-primary mb-1">{product.categoryName}</p>}
              <h1 className="text-3xl font-serif font-bold text-foreground">{product.name}</h1>
              {product.sellerName && <p className="text-sm text-muted-foreground mt-1">by {product.sellerName}</p>}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex">
                {[1,2,3,4,5].map(s => <Star key={s} className={`w-4 h-4 ${s <= Math.round(product.averageRating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />)}
              </div>
              <span className="text-sm font-medium">{product.averageRating > 0 ? product.averageRating.toFixed(1) : "No ratings"}</span>
              {product.reviewCount > 0 && <span className="text-sm text-muted-foreground">({product.reviewCount} reviews)</span>}
            </div>

            <div className="text-4xl font-bold text-foreground">EGP {product.price.toLocaleString()}</div>

            <p className="text-muted-foreground leading-relaxed">{product.description}</p>

            <div className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1 rounded-full ${product.stockQuantity > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
              <span className={`w-2 h-2 rounded-full ${product.stockQuantity > 0 ? "bg-green-500" : "bg-red-500"}`} />
              {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : "Out of stock"}
            </div>

            {product.stockQuantity > 0 && (
              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center border border-border rounded-lg">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-muted rounded-l-lg transition-colors"><Minus className="w-4 h-4" /></button>
                  <span className="px-4 py-2 text-sm font-semibold min-w-[3rem] text-center">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(product.stockQuantity, q + 1))} className="px-3 py-2 hover:bg-muted rounded-r-lg transition-colors"><Plus className="w-4 h-4" /></button>
                </div>
                <button
                  onClick={handleAddToCart}
                  disabled={addToCart.isPending}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 px-6 rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-md shadow-primary/20"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <div className="border-t border-border pt-10">
          <h2 className="text-2xl font-serif font-bold text-foreground mb-6">Customer Reviews</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              {reviews?.data?.length === 0 && <p className="text-muted-foreground text-sm">No reviews yet. Be the first!</p>}
              <div className="space-y-4">
                {reviews?.data?.map(r => (
                  <div key={r.id} className="bg-card border border-border rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                        {r.customerName?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{r.customerName ?? "Anonymous"}</p>
                        <div className="flex">
                          {[1,2,3,4,5].map(s => <Star key={s} className={`w-3 h-3 ${s <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/20"}`} />)}
                        </div>
                      </div>
                      <span className="ml-auto text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</span>
                    </div>
                    {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                  </div>
                ))}
              </div>
            </div>

            {isSignedIn && (
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">Write a Review</h3>
                <form onSubmit={handleReview} className="space-y-4 bg-card border border-border rounded-xl p-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Rating</label>
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(s => (
                        <button type="button" key={s} onClick={() => setRating(s)}>
                          <Star className={`w-6 h-6 ${s <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"} hover:text-amber-400 transition-colors`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Comment (optional)</label>
                    <textarea
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      rows={3}
                      placeholder="Share your experience..."
                      className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={createReview.isPending}
                    className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
                  >
                    Submit Review
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
