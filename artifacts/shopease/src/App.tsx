import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useAuth, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useSyncUser, useGetMe, setAuthTokenGetter } from "@workspace/api-client-react";
import HomePage from "@/pages/HomePage";
import ProductsPage from "@/pages/ProductsPage";
import ProductDetailPage from "@/pages/ProductDetailPage";
import CartPage from "@/pages/CartPage";
import CheckoutPage from "@/pages/CheckoutPage";
import OrderConfirmationPage from "@/pages/OrderConfirmationPage";
import OrdersPage from "@/pages/OrdersPage";
import OrderDetailPage from "@/pages/OrderDetailPage";
import TrackOrderPage from "@/pages/TrackOrderPage";
import ProfilePage from "@/pages/ProfilePage";
import AccountPage from "@/pages/AccountPage";
import SellerDashboardPage from "@/pages/seller/DashboardPage";
import SellerProductsPage from "@/pages/seller/ProductsPage";
import SellerOrdersPage from "@/pages/seller/OrdersPage";
import SellerInventoryPage from "@/pages/seller/InventoryPage";
import AdminDashboardPage from "@/pages/admin/DashboardPage";
import AdminUsersPage from "@/pages/admin/UsersPage";
import AdminOrdersPage from "@/pages/admin/OrdersPage";
import AdminProductsPage from "@/pages/admin/ProductsPage";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 1000 * 30 },
  },
});

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(20, 80%, 44%)",
    colorForeground: "hsl(20, 20%, 15%)",
    colorMutedForeground: "hsl(20, 10%, 40%)",
    colorDanger: "hsl(0, 80%, 50%)",
    colorBackground: "hsl(0, 0%, 100%)",
    colorInput: "hsl(20, 15%, 98%)",
    colorInputForeground: "hsl(20, 20%, 15%)",
    colorNeutral: "hsl(20, 15%, 90%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl border border-border",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-bold text-foreground",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-foreground font-medium",
    footerActionLink: "text-primary hover:text-primary/90 font-medium",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground",
    identityPreviewEditButton: "text-primary hover:text-primary/90",
    formFieldSuccessText: "text-green-600",
    alertText: "text-red-600",
    logoBox: "flex justify-center mb-4",
    socialButtonsBlockButton: "border-border hover:bg-muted/50",
    formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90 font-medium",
    formFieldInput: "border-input bg-background focus:ring-primary text-foreground",
    footerAction: "justify-center",
    dividerLine: "bg-border",
    alert: "bg-destructive/10 border border-destructive/20",
    userButtonPopoverCard: "!bg-white !border !border-border !shadow-xl",
    userButtonPopoverMain: "!bg-white",
    userButtonPopoverActions: "!bg-white",
    userButtonPopoverActionButton: "!text-foreground hover:!bg-muted",
    userButtonPopoverActionButtonText: "!text-foreground !font-medium",
    userButtonPopoverActionButtonIcon: "!text-foreground",
    userButtonPopoverFooter: "!bg-white !border-t !border-border",
    userPreviewMainIdentifier: "!text-foreground !font-semibold",
    userPreviewSecondaryIdentifier: "!text-muted-foreground",
  },
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);
  return null;
}

function AuthTokenBridge() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      setAuthTokenGetter(() => getToken());
    } else {
      setAuthTokenGetter(null);
    }
    return () => setAuthTokenGetter(null);
  }, [isLoaded, isSignedIn, getToken]);
  return null;
}

function AuthSync() {
  const { user, isLoaded, isSignedIn } = useUser();
  const syncUser = useSyncUser();
  const syncAttempted = useRef(false);
  useEffect(() => {
    if (isLoaded && isSignedIn && user && !syncAttempted.current) {
      syncAttempted.current = true;
      syncUser.mutate({
        data: {
          clerkId: user.id,
          email: user.primaryEmailAddress?.emailAddress || "",
          fullName: user.fullName || "User",
          avatarUrl: user.imageUrl,
        },
      }, {
        onError: () => {
          // Allow retry on next render if the token wasn't ready yet.
          syncAttempted.current = false;
        },
      });
    }
    if (!isSignedIn) {
      syncAttempted.current = false;
    }
  }, [isLoaded, isSignedIn, user]);
  return null;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" /></div>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  return <>{children}</>;
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted px-4 py-12">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted px-4 py-12">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function AppRouter() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey!}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <AuthTokenBridge />
        <AuthSync />
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/products" component={ProductsPage} />
          <Route path="/products/:id" component={ProductDetailPage} />
          <Route path="/cart" component={CartPage} />
          <Route path="/checkout">
            <RequireAuth><CheckoutPage /></RequireAuth>
          </Route>
          <Route path="/order-confirmation" component={OrderConfirmationPage} />
          <Route path="/orders">
            <RequireAuth><OrdersPage /></RequireAuth>
          </Route>
          <Route path="/orders/:id">
            <RequireAuth><OrderDetailPage /></RequireAuth>
          </Route>
          <Route path="/track" component={TrackOrderPage} />
          <Route path="/profile">
            <RequireAuth><ProfilePage /></RequireAuth>
          </Route>
          <Route path="/account">
            <RequireAuth><AccountPage /></RequireAuth>
          </Route>
          <Route path="/seller">
            <RequireAuth><SellerDashboardPage /></RequireAuth>
          </Route>
          <Route path="/seller/products">
            <RequireAuth><SellerProductsPage /></RequireAuth>
          </Route>
          <Route path="/seller/orders">
            <RequireAuth><SellerOrdersPage /></RequireAuth>
          </Route>
          <Route path="/seller/inventory">
            <RequireAuth><SellerInventoryPage /></RequireAuth>
          </Route>
          <Route path="/admin">
            <RequireAuth><AdminDashboardPage /></RequireAuth>
          </Route>
          <Route path="/admin/users">
            <RequireAuth><AdminUsersPage /></RequireAuth>
          </Route>
          <Route path="/admin/orders">
            <RequireAuth><AdminOrdersPage /></RequireAuth>
          </Route>
          <Route path="/admin/products">
            <RequireAuth><AdminProductsPage /></RequireAuth>
          </Route>
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          <Route component={NotFound} />
        </Switch>
        <Toaster />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  if (!clerkPubKey) {
    return <div className="min-h-screen flex items-center justify-center text-destructive">Missing VITE_CLERK_PUBLISHABLE_KEY</div>;
  }
  return (
    <WouterRouter base={basePath}>
      <AppRouter />
    </WouterRouter>
  );
}

export default App;
