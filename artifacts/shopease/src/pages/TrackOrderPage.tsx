import { useState } from "react";
import { useSearch } from "wouter";
import Layout from "@/components/Layout";
import { useTrackOrder } from "@workspace/api-client-react";
import { Search, Package, CheckCircle, Clock } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "text-yellow-600",
  confirmed: "text-blue-600",
  processing: "text-purple-600",
  shipped: "text-indigo-600",
  delivered: "text-green-600",
  cancelled: "text-red-600",
};

export default function TrackOrderPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [orderNumber, setOrderNumber] = useState(params.get("orderNumber") ?? "");
  const [query, setQuery] = useState(params.get("orderNumber") ?? "");

  const { data: rawData, isLoading, isError } = useTrackOrder(query, {
    query: { enabled: !!query },
  });
  const data =
    rawData && typeof rawData === "object" && "orderNumber" in rawData
      ? rawData
      : null;
  const hasError = isError || (!!query && !isLoading && rawData !== undefined && !data);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQuery(orderNumber);
  }

  return (
    <Layout>
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <Package className="w-12 h-12 mx-auto mb-3 text-primary/70" />
          <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Track Your Order</h1>
          <p className="text-muted-foreground">Enter your order number to see real-time status</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 mb-8">
          <input
            type="text"
            value={orderNumber}
            onChange={e => setOrderNumber(e.target.value)}
            placeholder="e.g. SE-1234567890-123"
            className="flex-1 text-sm bg-card border border-border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-ring font-mono"
          />
          <button type="submit" disabled={!orderNumber} className="bg-primary text-primary-foreground px-5 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center gap-2">
            <Search className="w-4 h-4" />
          </button>
        </form>

        {isLoading && <div className="text-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" /></div>}

        {hasError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center">
            <p className="text-red-700 font-medium">Order not found</p>
            <p className="text-sm text-red-500 mt-1">Double-check your order number and try again</p>
          </div>
        )}

        {data && (
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Order Number</p>
                <p className="font-mono font-bold text-foreground">{data.orderNumber}</p>
              </div>
              <span className={`text-sm font-semibold capitalize ${STATUS_COLORS[data.status] ?? "text-foreground"}`}>
                {data.status}
              </span>
            </div>

            <h2 className="text-sm font-semibold text-foreground mb-4">Status History</h2>
            <div className="space-y-3">
              {data.statusHistory?.map((h: any, i: number) => (
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${i === 0 ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {i === 0 ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    {i < (data.statusHistory?.length ?? 0) - 1 && <div className="w-0.5 h-full bg-border mt-1" />}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-semibold text-foreground capitalize">{h.status}</p>
                    {h.note && <p className="text-xs text-muted-foreground">{h.note}</p>}
                    <p className="text-xs text-muted-foreground mt-0.5">{new Date(h.createdAt).toLocaleString("en-EG")}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
