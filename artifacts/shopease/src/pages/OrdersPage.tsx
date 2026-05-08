import { Link } from "wouter";
import { Package, ChevronRight } from "lucide-react";
import Layout from "@/components/Layout";
import { useListMyOrders } from "@workspace/api-client-react";
import { useState } from "react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-50 text-yellow-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-600",
};

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useListMyOrders({ params: { page, limit: 10 } });

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-10 space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}
        </div>
      </Layout>
    );
  }

  const orders = data?.data ?? [];

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">My Orders</h1>

        {orders.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground mb-4">No orders yet</p>
            <Link to="/products" className="text-primary hover:underline text-sm">Browse products</Link>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {orders.map(order => (
                <Link key={order.id} to={`/orders/${order.id}`}>
                  <div className="bg-card border border-border rounded-xl p-4 hover:shadow-sm hover:border-primary/20 transition-all flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-foreground font-mono">{order.orderNumber}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[order.status] ?? "bg-muted text-muted-foreground"}`}>
                          {order.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("en-EG", { year: "numeric", month: "short", day: "numeric" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-foreground">EGP {order.total.toLocaleString()}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
            {(data?.totalPages ?? 1) > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted transition-colors">Prev</button>
                <span className="px-4 py-2 text-sm text-muted-foreground">{page} / {data?.totalPages}</span>
                <button disabled={page === data?.totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted transition-colors">Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
