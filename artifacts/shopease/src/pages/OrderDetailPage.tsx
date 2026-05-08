import { useParams, Link } from "wouter";
import { ChevronLeft, Package } from "lucide-react";
import Layout from "@/components/Layout";
import { useGetOrder } from "@workspace/api-client-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-50 text-yellow-700 border-yellow-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  processing: "bg-purple-50 text-purple-700 border-purple-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-600 border-red-200",
};

const STATUS_STEPS = ["confirmed", "processing", "shipped", "delivered"];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading } = useGetOrder(parseInt(id));

  if (isLoading) {
    return <Layout><div className="max-w-3xl mx-auto px-4 py-10 space-y-4">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}</div></Layout>;
  }

  if (!order) {
    return <Layout><div className="max-w-3xl mx-auto px-4 py-20 text-center"><p className="text-muted-foreground">Order not found</p><Link to="/orders" className="text-primary hover:underline mt-4 block">Back to orders</Link></div></Layout>;
  }

  const currentStep = STATUS_STEPS.indexOf(order.status);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to="/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ChevronLeft className="w-4 h-4" /> My Orders
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-serif font-bold text-foreground font-mono">{order.orderNumber}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">{new Date(order.createdAt).toLocaleDateString("en-EG", { dateStyle: "long" })}</p>
          </div>
          <span className={`text-sm font-semibold px-3 py-1.5 rounded-full border capitalize ${STATUS_COLORS[order.status] ?? "bg-muted text-muted-foreground border-border"}`}>
            {order.status}
          </span>
        </div>

        {/* Status timeline */}
        {order.status !== "cancelled" && (
          <div className="bg-card border border-border rounded-xl p-5 mb-5">
            <div className="relative flex justify-between">
              <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
              <div className="absolute top-4 left-0 h-0.5 bg-primary transition-all" style={{ width: `${Math.max(0, currentStep / (STATUS_STEPS.length - 1)) * 100}%` }} />
              {STATUS_STEPS.map((step, i) => (
                <div key={step} className="flex flex-col items-center gap-2 relative z-10">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-bold transition-colors ${i <= currentStep ? "bg-primary border-primary text-primary-foreground" : "bg-background border-border text-muted-foreground"}`}>
                    {i + 1}
                  </div>
                  <span className="text-[10px] font-medium capitalize text-muted-foreground hidden sm:block">{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Items */}
        <div className="bg-card border border-border rounded-xl p-5 mb-5">
          <h2 className="font-semibold text-foreground mb-4">Items</h2>
          <div className="space-y-3">
            {order.items?.map((item: any) => (
              <div key={item.id} className="flex gap-3 items-center">
                <div className="w-12 h-12 bg-muted rounded-lg overflow-hidden shrink-0">
                  {item.productImageUrl ? <img src={item.productImageUrl} alt={item.productName} className="w-full h-full object-cover" /> : <Package className="w-full h-full p-3 text-muted-foreground/30" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">EGP {item.price.toLocaleString()} x {item.quantity}</p>
                </div>
                <p className="text-sm font-semibold text-foreground shrink-0">EGP {item.subtotal.toLocaleString()}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>EGP {order.subtotal.toLocaleString()}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Delivery</span><span>EGP {order.deliveryFee.toLocaleString()}</span></div>
            <div className="flex justify-between font-bold text-foreground"><span>Total</span><span>EGP {order.total.toLocaleString()}</span></div>
          </div>
        </div>

        {/* Delivery address */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-3">Delivery Address</h2>
          <p className="text-sm text-muted-foreground">{(order.deliveryAddress as any)?.street}, {(order.deliveryAddress as any)?.district}, {(order.deliveryAddress as any)?.city}</p>
          <p className="text-sm text-muted-foreground">{(order.deliveryAddress as any)?.phone}</p>
        </div>
      </div>
    </Layout>
  );
}
