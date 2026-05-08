import Layout from "@/components/Layout";
import { useGetInventory } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Package, AlertTriangle } from "lucide-react";

export default function SellerInventoryPage() {
  const { data: inventory = [], isLoading } = useGetInventory();

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-serif font-bold text-foreground">Inventory</h1>
          <Link to="/seller/products" className="text-sm text-primary hover:underline">Manage Products</Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : inventory.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground">No products in inventory</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["Product", "Stock", "Status"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(inventory as any[]).map((item) => (
                    <tr key={item.productId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{item.productName}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-bold ${item.stockQuantity === 0 ? "text-red-600" : item.isLowStock ? "text-amber-600" : "text-foreground"}`}>
                          {item.stockQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {item.stockQuantity === 0 ? (
                          <span className="flex items-center gap-1 text-xs font-medium text-red-600"><AlertTriangle className="w-3.5 h-3.5" /> Out of stock</span>
                        ) : item.isLowStock ? (
                          <span className="flex items-center gap-1 text-xs font-medium text-amber-600"><AlertTriangle className="w-3.5 h-3.5" /> Low stock</span>
                        ) : (
                          <span className="text-xs font-medium text-green-600">In stock</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
