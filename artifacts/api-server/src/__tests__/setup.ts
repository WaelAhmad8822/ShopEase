import { vi } from "vitest";

vi.mock("@workspace/api-zod", () => {
  const zod = require("zod");
  return {
    HealthCheckResponse: zod.object({ status: zod.string() }),
  };
});

vi.mock("pino-http", () => ({
  default: () => (req: Record<string, unknown>, _res: unknown, next: () => void) => {
    req.log = {
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
    };
    next();
  },
}));

vi.mock("pino", () => ({
  default: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() })),
  }),
}));

vi.mock("@workspace/db", () => {
  const makeChain = (resolveWith: unknown = []) => {
    const chain: Record<string, unknown> = {};
    for (const m of ["from","leftJoin","where","groupBy","orderBy","limit","offset","returning","values","set"]) {
      chain[m] = vi.fn(() => chain);
    }
    chain.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
      Promise.resolve(resolveWith).then(resolve, reject);
    return chain;
  };

  return {
    db: {
      select: vi.fn(() => makeChain([])),
      insert: vi.fn(() => makeChain([])),
      update: vi.fn(() => makeChain([])),
      delete: vi.fn(() => makeChain()),
    },
    usersTable: { id: "id", clerkId: "clerk_id", email: "email", fullName: "full_name",
      phone: "phone", role: "role", avatarUrl: "avatar_url", createdAt: "created_at", updatedAt: "updated_at" },
    categoriesTable: { id: "id", name: "name", slug: "slug", imageUrl: "image_url" },
    productsTable: { id: "id", name: "name", description: "description", price: "price",
      stockQuantity: "stock_quantity", imageUrl: "image_url", images: "images",
      averageRating: "average_rating", reviewCount: "review_count", categoryId: "category_id",
      sellerId: "seller_id", isActive: "is_active", createdAt: "created_at", updatedAt: "updated_at" },
    cartsTable: { id: "id", userId: "user_id" },
    cartItemsTable: { id: "id", cartId: "cart_id", productId: "product_id", quantity: "quantity" },
    ordersTable: { id: "id", orderNumber: "order_number", customerId: "customer_id",
      status: "status", paymentMethod: "payment_method", deliveryAddress: "delivery_address",
      subtotal: "subtotal", deliveryFee: "delivery_fee", total: "total", note: "note",
      createdAt: "created_at", updatedAt: "updated_at" },
    orderItemsTable: { id: "id", orderId: "order_id", productId: "product_id",
      productName: "product_name", productImageUrl: "product_image_url", price: "price",
      quantity: "quantity", subtotal: "subtotal" },
    orderStatusHistoryTable: { id: "id", orderId: "order_id", status: "status",
      note: "note", createdAt: "created_at" },
    reviewsTable: { id: "id", productId: "product_id", customerId: "customer_id",
      rating: "rating", comment: "comment", createdAt: "created_at" },
  };
});

vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  getAuth: vi.fn(() => ({ userId: "test-user-id" })),
}));

vi.mock("@clerk/shared/keys", () => ({
  publishableKeyFromHost: () => "pk_test_mock",
}));

vi.mock("../middlewares/clerkProxyMiddleware", () => ({
  CLERK_PROXY_PATH: "/api/__clerk",
  clerkProxyMiddleware: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  getClerkProxyHost: () => "localhost",
}));
