import { useState } from "react";
import Layout from "@/components/Layout";
import { useGetMe, useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useListCategories } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Package, X } from "lucide-react";

interface ProductForm {
  name: string; description: string; price: string;
  stockQuantity: string; categoryId: string; imageUrl: string;
}

const EMPTY_FORM: ProductForm = { name: "", description: "", price: "", stockQuantity: "0", categoryId: "", imageUrl: "" };

export default function SellerProductsPage() {
  const { data: me } = useGetMe();
  const { data, refetch } = useListProducts({ sellerId: me?.id as any, limit: 50 });
  const { data: categories = [] } = useListCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);

  const products = data?.data ?? [];

  function openCreate() { setForm(EMPTY_FORM); setEditId(null); setShowForm(true); }
  function openEdit(p: (typeof products)[0]) {
    setForm({ name: p.name, description: p.description, price: String(p.price), stockQuantity: String(p.stockQuantity), categoryId: String(p.categoryId), imageUrl: p.imageUrl ?? "" });
    setEditId(p.id); setShowForm(true);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { name: form.name, description: form.description, price: parseFloat(form.price), stockQuantity: parseInt(form.stockQuantity), categoryId: parseInt(form.categoryId), imageUrl: form.imageUrl || undefined };
    if (editId) {
      updateProduct.mutate({ productId: editId, data: payload }, {
        onSuccess: () => { toast({ title: "Product updated" }); setShowForm(false); refetch(); },
        onError: () => toast({ title: "Error", variant: "destructive" }),
      });
    } else {
      createProduct.mutate({ data: payload }, {
        onSuccess: () => { toast({ title: "Product created" }); setShowForm(false); refetch(); },
        onError: () => toast({ title: "Error", variant: "destructive" }),
      });
    }
  }

  function handleDelete(id: number) {
    if (!confirm("Delete this product?")) return;
    deleteProduct.mutate({ productId: id }, {
      onSuccess: () => { toast({ title: "Product deleted" }); refetch(); },
    });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-serif font-bold text-foreground">My Products</h1>
          <button onClick={openCreate} className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors text-sm">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>

        {/* Form modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">{editId ? "Edit Product" : "New Product"}</h2>
                <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {[
                  { name: "name", label: "Product Name", type: "text", required: true, placeholder: "Handmade Ceramic Mug" },
                  { name: "price", label: "Price (EGP)", type: "number", required: true, placeholder: "150" },
                  { name: "stockQuantity", label: "Stock Quantity", type: "number", required: true, placeholder: "10" },
                  { name: "imageUrl", label: "Image URL", type: "url", required: false, placeholder: "https://..." },
                ].map(({ name, label, type, required, placeholder }) => (
                  <div key={name}>
                    <label className="block text-sm font-medium text-foreground mb-1.5">{label}{required && " *"}</label>
                    <input name={name} type={type} value={form[name as keyof ProductForm]} onChange={handleChange} required={required} placeholder={placeholder}
                      className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring" />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Category *</label>
                  <select name="categoryId" value={form.categoryId} onChange={handleChange} required className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Description *</label>
                  <textarea name="description" value={form.description} onChange={handleChange} required rows={3}
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
                  <button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60">
                    {editId ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="text-center py-16">
              <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-muted-foreground">No products yet</p>
              <button onClick={openCreate} className="mt-3 text-sm text-primary hover:underline">Add your first product</button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["Product", "Price", "Stock", "Rating", "Active", "Actions"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                            {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-full h-full p-2.5 text-muted-foreground/30" />}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.categoryName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold">EGP {p.price.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.stockQuantity < 5 ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>{p.stockQuantity}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.averageRating > 0 ? p.averageRating.toFixed(1) : "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.isActive ? "bg-green-50 text-green-700" : "bg-muted text-muted-foreground"}`}>{p.isActive ? "Active" : "Inactive"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
