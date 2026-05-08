import Layout from "@/components/Layout";
import { UserProfile } from "@clerk/react";
import { Link } from "wouter";
import { ChevronLeft, Store, Loader2 } from "lucide-react";
import { useGetMe, useBecomeSeller, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function AccountPage() {
  const { data: me } = useGetMe();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const becomeSeller = useBecomeSeller({
    mutation: {
      onSuccess: (updated) => {
        queryClient.setQueryData(getGetMeQueryKey(), updated);
        toast({ title: "You're now a seller!", description: "The Seller Dashboard is available in the menu." });
      },
      onError: () => {
        toast({ variant: "destructive", title: "Couldn't enable seller mode", description: "Please try again." });
      },
    },
  });

  const isSeller = me?.role === "seller" || me?.role === "admin";

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-3"
          >
            <ChevronLeft className="w-4 h-4" /> Back to My Profile
          </Link>
          <h1 className="text-3xl font-serif font-bold text-foreground">Account</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your sign-in email, password, and connected accounts.</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 sm:p-6 mb-6 flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-foreground">Sell on ShopEase</h2>
            {isSeller ? (
              <p className="text-sm text-muted-foreground mt-1">
                You're already a seller. Open the <Link to="/seller" className="text-primary hover:underline">Seller Dashboard</Link> to manage your products.
              </p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground mt-1">
                  List products, track orders, and manage your inventory from the Seller Dashboard.
                </p>
                <Button
                  className="mt-3"
                  onClick={() => becomeSeller.mutate()}
                  disabled={becomeSeller.isPending || !me}
                  data-testid="button-become-seller"
                >
                  {becomeSeller.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enabling…
                    </>
                  ) : (
                    "Become a seller"
                  )}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-2 sm:p-4 overflow-hidden">
          <UserProfile
            routing="hash"
            appearance={{ elements: { rootBox: "w-full", cardBox: "!w-full !shadow-none !border-0 !max-w-none" } }}
          />
        </div>
      </div>
    </Layout>
  );
}
