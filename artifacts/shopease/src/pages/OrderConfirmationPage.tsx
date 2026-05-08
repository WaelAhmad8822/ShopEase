import { useSearch } from "wouter";
import { Link } from "wouter";
import { CheckCircle, ArrowRight, Package } from "lucide-react";
import Layout from "@/components/Layout";

export default function OrderConfirmationPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const orderNumber = params.get("orderNumber");

  return (
    <Layout>
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Order Placed!</h1>
        <p className="text-muted-foreground mb-6">
          Your order has been confirmed. We'll notify you when it ships.
        </p>

        {orderNumber && (
          <div className="bg-card border border-border rounded-xl p-4 mb-8">
            <p className="text-xs text-muted-foreground mb-1">Order Number</p>
            <p className="text-xl font-mono font-bold text-primary">{orderNumber}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/orders" className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors">
            <Package className="w-4 h-4" /> My Orders
          </Link>
          {orderNumber && (
            <Link to={`/track?orderNumber=${orderNumber}`} className="inline-flex items-center justify-center gap-2 bg-card border border-border text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-muted transition-colors">
              Track Order <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <Link to="/products" className="inline-flex items-center justify-center gap-2 bg-card border border-border text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-muted transition-colors">
            Continue Shopping
          </Link>
        </div>
      </div>
    </Layout>
  );
}
