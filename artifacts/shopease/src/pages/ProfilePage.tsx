import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { useGetMe, useUpdateMe } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { UserCircle, Save, ShieldCheck, ChevronRight } from "lucide-react";
import { Link } from "wouter";

export default function ProfilePage() {
  const { data: me, isLoading } = useGetMe();
  const updateMe = useUpdateMe();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (me) { setFullName(me.fullName ?? ""); setPhone(me.phone ?? ""); }
  }, [me]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateMe.mutate(
      { data: { fullName, phone } },
      {
        onSuccess: () => toast({ title: "Profile updated" }),
        onError: () => toast({ title: "Failed to update profile", variant: "destructive" }),
      },
    );
  }

  if (isLoading) {
    return <Layout><div className="max-w-lg mx-auto px-4 py-10"><div className="h-48 bg-muted rounded-xl animate-pulse" /></div></Layout>;
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-serif font-bold text-foreground">My Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your shop details and account security.</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 mb-8 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <UserCircle className="w-10 h-10" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">{me?.fullName}</p>
            <p className="text-sm text-muted-foreground truncate">{me?.email}</p>
            <span className="text-xs font-medium capitalize bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full mt-1.5 inline-block">{me?.role}</span>
          </div>
        </div>

        <section className="mb-10">
          <div className="mb-4">
            <h2 className="text-xl font-serif font-bold text-foreground">Shop Details</h2>
            <p className="text-sm text-muted-foreground">Used for orders and shipping. Saved to your ShopEase profile.</p>
          </div>
          <form onSubmit={handleSave} className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Full Name</label>
              <input
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Phone</label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                type="tel"
                placeholder="+20 1XX XXX XXXX"
                className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={updateMe.isPending}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 px-6 rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </form>
        </section>

        <section>
          <div className="mb-4">
            <h2 className="text-xl font-serif font-bold text-foreground">Account &amp; Security</h2>
            <p className="text-sm text-muted-foreground">Sign-in email, password, and connected accounts.</p>
          </div>
          <Link
            to="/account"
            className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 hover:border-primary/50 hover:bg-muted/30 transition-colors group"
          >
            <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground">Manage account</p>
              <p className="text-sm text-muted-foreground">Update email, password, and connected accounts.</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
          </Link>
        </section>
      </div>
    </Layout>
  );
}
