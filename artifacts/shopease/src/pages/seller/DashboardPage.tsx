import { useState } from "react";
import { Link } from "wouter";
import Layout from "@/components/Layout";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { TrendingUp, ShoppingBag, Package, AlertTriangle, ArrowRight } from "lucide-react";

type Period = "7d" | "30d" | "1y";

export default function SellerDashboardPage() {
  const [period, setPeriod] = useState<Period>("30d");
  const { data, isLoading } = useGetDashboardSummary({ params: { period } });

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-serif font-bold text-foreground">Seller Dashboard</h1>
          <div className="flex bg-muted rounded-lg p-0.5">
            {(["7d", "30d", "1y"] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${period === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                {p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : "1 Year"}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[1,2,3,4].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: "Total Revenue", value: `EGP ${(data?.totalRevenue ?? 0).toLocaleString()}`, icon: TrendingUp, color: "bg-primary/10 text-primary" },
                { label: "Total Orders", value: data?.totalOrders ?? 0, icon: ShoppingBag, color: "bg-blue-50 text-blue-600" },
                { label: "Delivered", value: data?.ordersByStatus?.delivered ?? 0, icon: Package, color: "bg-green-50 text-green-600" },
                { label: "Cancelled", value: data?.ordersByStatus?.cancelled ?? 0, icon: AlertTriangle, color: "bg-red-50 text-red-600" },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-card border border-border rounded-xl p-4">
                  <div className={`w-10 h-10 rounded-full ${color} flex items-center justify-center mb-3`}><Icon className="w-5 h-5" /></div>
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </div>
              ))}
            </div>

            {/* Revenue chart */}
            <div className="bg-card border border-border rounded-xl p-6 mb-8">
              <h2 className="text-lg font-semibold text-foreground mb-4">Revenue Over Time</h2>
              {(data?.revenueChart?.length ?? 0) === 0 ? (
                <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">No data for this period</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data?.revenueChart ?? []} margin={{ top: 4, right: 4, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} width={55} tickFormatter={(v) => `EGP ${v}`} />
                    <Tooltip
                      contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "8px", fontSize: "12px" }}
                      formatter={(v: number) => [`EGP ${v.toLocaleString()}`, "Revenue"]}
                    />
                    <Bar dataKey="revenue" fill="hsl(20,80%,44%)" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Top products & quick links */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-lg font-semibold text-foreground mb-4">Top Products</h2>
                {!data?.topProducts?.length ? (
                  <p className="text-sm text-muted-foreground">No sales yet</p>
                ) : (
                  <div className="space-y-3">
                    {data.topProducts.map((p: any) => (
                      <div key={p.productId} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                          {p.imageUrl ? <img src={p.imageUrl} alt={p.productName} className="w-full h-full object-cover" /> : <Package className="w-full h-full p-2.5 text-muted-foreground/30" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{p.productName}</p>
                          <p className="text-xs text-muted-foreground">{p.totalSold} sold</p>
                        </div>
                        <p className="text-sm font-bold text-foreground shrink-0">EGP {p.revenue.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
                <div className="space-y-2">
                  {[
                    { to: "/seller/products", label: "Manage Products" },
                    { to: "/seller/orders", label: "View Orders" },
                    { to: "/seller/inventory", label: "Check Inventory" },
                  ].map(({ to, label }) => (
                    <Link key={to} to={to}>
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors border border-transparent hover:border-border">
                        <span className="text-sm font-medium text-foreground">{label}</span>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
