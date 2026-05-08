import { useState } from "react";
import Layout from "@/components/Layout";
import { useAdminListProducts, useUpdateProduct } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Package } from "lucide-react";

export default function AdminProductsPage() {
  const [page, setPage] = useState(1);
  const { data, refetch } = useAdminListProducts({ params: { page, limit: 20 } });
  const updateProduct = useUpdateProduct();
  const { toast } = useToast();

  const products = data?.data ?? [];

  function handleToggleActive(id: number, current: boolean) {
    updateProduct.mutate({ productId: id, data: { isActive: !current } }, {
      onSuccess: () => { toast({ title: `Product ${!current ? "activated" : "deactivated"}` }); refetch(); },
      onError: () => toast({ title: "Error", variant: "destructive" }),
    });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">All Products</h1>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="text-center py-16"><Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">No products yet</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["Product", "Price", "Stock", "Rating", "Status", "Toggle"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map((p: any) => (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                            {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-full h-full p-2.5 text-muted-foreground/30" />}
                          </div>
                          <div>
                            <p className="font-medium text-foreground line-clamp-1">{p.name}</p>
                            <p className="text-xs text-muted-foreground">ID: {p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">EGP {p.price.toLocaleString()}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.stockQuantity}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.averageRating > 0 ? p.averageRating.toFixed(1) : "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.isActive ? "bg-green-50 text-green-700" : "bg-muted text-muted-foreground"}`}>
                          {p.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleActive(p.id, p.isActive)}
                          className={`text-xs font-medium px-3 py-1 rounded-md transition-colors ${p.isActive ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-700 hover:bg-green-100"}`}
                        >
                          {p.isActive ? "Deactivate" : "Activate"}
                        </button>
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
