import { Link } from "wouter";
import Layout from "@/components/Layout";
import { useGetAdminStats } from "@workspace/api-client-react";
import { Users, Package, ShoppingBag, TrendingUp, ArrowRight } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-50 text-yellow-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-600",
};

export default function AdminDashboardPage() {
  const { data, isLoading } = useGetAdminStats();

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">Admin Dashboard</h1>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[1,2,3,4,5].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {[
                { label: "Total Users", value: data?.totalUsers ?? 0, icon: Users, color: "bg-blue-50 text-blue-600" },
                { label: "Sellers", value: data?.totalSellers ?? 0, icon: Users, color: "bg-purple-50 text-purple-600" },
                { label: "Products", value: data?.totalProducts ?? 0, icon: Package, color: "bg-primary/10 text-primary" },
                { label: "Orders", value: data?.totalOrders ?? 0, icon: ShoppingBag, color: "bg-green-50 text-green-600" },
                { label: "Revenue", value: `EGP ${(data?.totalRevenue ?? 0).toLocaleString()}`, icon: TrendingUp, color: "bg-amber-50 text-amber-600" },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-card border border-border rounded-xl p-4">
                  <div className={`w-10 h-10 rounded-full ${color} flex items-center justify-center mb-3`}><Icon className="w-5 h-5" /></div>
                  <p className="text-xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </div>
              ))}
            </div>

            {/* Recent orders */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-foreground">Recent Orders</h2>
                  <Link to="/admin/orders" className="text-xs text-primary hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
                </div>
                <div className="space-y-2">
                  {(data?.recentOrders ?? []).map((o: any) => (
                    <div key={o.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground font-mono">{o.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">EGP {o.total.toLocaleString()}</p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[o.status] ?? "bg-muted text-muted-foreground"}`}>{o.status}</span>
                    </div>
                  ))}
                  {!data?.recentOrders?.length && <p className="text-sm text-muted-foreground">No orders yet</p>}
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-lg font-semibold text-foreground mb-4">Admin Actions</h2>
                <div className="space-y-2">
                  {[
                    { to: "/admin/users", label: "Manage Users" },
                    { to: "/admin/orders", label: "Manage Orders" },
                    { to: "/admin/products", label: "Manage Products" },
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
