import { useState } from "react";
import Layout from "@/components/Layout";
import { useAdminListOrders, useUpdateOrderStatus } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Package } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-50 text-yellow-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-600",
};

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const { data, refetch } = useAdminListOrders({ params: { page, limit: 20 } });
  const updateStatus = useUpdateOrderStatus();
  const { toast } = useToast();

  const orders = data?.data ?? [];

  function handleStatus(orderId: number, status: string) {
    updateStatus.mutate({ orderId, data: { status } }, {
      onSuccess: () => { toast({ title: "Status updated" }); refetch(); },
      onError: () => toast({ title: "Error", variant: "destructive" }),
    });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">All Orders</h1>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {orders.length === 0 ? (
            <div className="text-center py-16"><Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">No orders yet</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["Order #", "Date", "Total", "Payment", "Status", "Update Status"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((o: any) => (
                    <tr key={o.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-foreground">{o.orderNumber}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-semibold text-foreground">EGP {o.total.toLocaleString()}</td>
                      <td className="px-4 py-3 text-muted-foreground capitalize">{o.paymentMethod.replace(/_/g, " ")}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[o.status] ?? "bg-muted text-muted-foreground"}`}>{o.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={e => handleStatus(o.id, e.target.value)}
                          className="text-xs bg-background border border-border rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ring"
                        >
                          {["pending","confirmed","processing","shipped","delivered","cancelled"].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {(data?.totalPages ?? 1) > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Prev</button>
            <span className="px-4 py-2 text-sm text-muted-foreground">{page} / {data?.totalPages}</span>
            <button disabled={page === data?.totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Next</button>
          </div>
        )}
      </div>
    </Layout>
  );
}
