import { useState } from "react";
import { useLocation } from "wouter";
import Layout from "@/components/Layout";
import { useGetCart, useCreateOrder } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Truck, Banknote } from "lucide-react";

type PaymentMethod = "cash_on_delivery" | "credit_card" | "fawry";

export default function CheckoutPage() {
  const [, setLocation] = useLocation();
  const { data: cart } = useGetCart();
  const createOrder = useCreateOrder();
  const { toast } = useToast();

  const [form, setForm] = useState({
    street: "", district: "", city: "Cairo", postalCode: "", phone: "", note: "",
  });
  const [payment, setPayment] = useState<PaymentMethod>("cash_on_delivery");

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.street || !form.district || !form.city || !form.phone) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    createOrder.mutate({
      data: {
        deliveryAddress: {
          street: form.street,
          district: form.district,
          city: form.city,
          postalCode: form.postalCode || undefined,
          phone: form.phone,
        },
        paymentMethod: payment,
        note: form.note || undefined,
      },
    }, {
      onSuccess: (order) => {
        setLocation(`/order-confirmation?orderNumber=${order.orderNumber}`);
      },
      onError: () => toast({ title: "Failed to place order", description: "Please try again", variant: "destructive" }),
    });
  }

  const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; icon: React.ReactNode }[] = [
    { value: "cash_on_delivery", label: "Cash on Delivery", icon: <Banknote className="w-5 h-5" /> },
    { value: "credit_card", label: "Credit / Debit Card", icon: <CreditCard className="w-5 h-5" /> },
    { value: "fawry", label: "Fawry", icon: <span className="text-sm font-bold">F</span> },
  ];

  const subtotal = cart?.totalPrice ?? 0;
  const total = subtotal + 30;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery address */}
            <section className="bg-card border border-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-5 flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" /> Delivery Address
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">Street Address *</label>
                  <input name="street" value={form.street} onChange={handleChange} required placeholder="123 El-Tahrir St."
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">District *</label>
                  <input name="district" value={form.district} onChange={handleChange} required placeholder="Zamalek"
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">City *</label>
                  <select name="city" value={form.city} onChange={handleChange} className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring">
                    {["Cairo", "Alexandria", "Giza", "Luxor", "Aswan", "Hurghada", "Sharm El-Sheikh", "Port Said", "Suez", "Mansoura", "Tanta", "Asyut"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Postal Code</label>
                  <input name="postalCode" value={form.postalCode} onChange={handleChange} placeholder="11511"
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Phone *</label>
                  <input name="phone" value={form.phone} onChange={handleChange} required type="tel" placeholder="+20 1XX XXX XXXX"
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">Delivery Note</label>
                  <textarea name="note" value={form.note} onChange={handleChange} rows={2} placeholder="Any special instructions..."
                    className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
                </div>
              </div>
            </section>

            {/* Payment */}
            <section className="bg-card border border-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-5 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" /> Payment Method
              </h2>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map(opt => (
                  <label key={opt.value} className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${payment === opt.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}>
                    <input type="radio" name="payment" value={opt.value} checked={payment === opt.value} onChange={() => setPayment(opt.value)} className="accent-primary" />
                    <span className="text-primary">{opt.icon}</span>
                    <span className="text-sm font-medium text-foreground">{opt.label}</span>
                    {payment === opt.value && <span className="ml-auto text-xs text-primary font-medium">Selected</span>}
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Summary */}
          <div>
            <div className="bg-card border border-border rounded-xl p-5 sticky top-24">
              <h2 className="text-lg font-semibold text-foreground mb-4">Order Summary</h2>
              <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
                {cart?.items?.map(item => (
                  <div key={item.id} className="flex gap-2 text-sm">
                    <span className="text-muted-foreground flex-1 truncate">{item.productName} x{item.quantity}</span>
                    <span className="font-medium shrink-0">EGP {item.subtotal.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>EGP {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span>EGP 30</span>
                </div>
                <div className="flex justify-between font-bold text-foreground text-base pt-1 border-t border-border">
                  <span>Total</span>
                  <span>EGP {total.toLocaleString()}</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={createOrder.isPending || !cart?.items?.length}
                className="mt-5 w-full bg-primary text-primary-foreground py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-md shadow-primary/20"
              >
                {createOrder.isPending ? "Placing Order..." : `Place Order • EGP ${total.toLocaleString()}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
