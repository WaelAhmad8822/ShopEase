import { Router } from "express";
import { db } from "@workspace/db";
import { cartsTable, cartItemsTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { getAuth } from "@clerk/express";

const router = Router();

async function getOrCreateCart(userId: string) {
  let cart = await db.select().from(cartsTable).where(eq(cartsTable.userId, userId)).limit(1);
  if (!cart.length) {
    const inserted = await db.insert(cartsTable).values({ userId }).returning();
    cart = inserted;
  }
  return cart[0];
}

async function buildCartResponse(cartId: number) {
  const items = await db.select({
    item: cartItemsTable,
    product: productsTable,
  })
    .from(cartItemsTable)
    .leftJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.cartId, cartId));

  const formattedItems = items.map(({ item, product }) => ({
    id: item.id,
    productId: item.productId,
    productName: product?.name ?? "",
    productImageUrl: product?.imageUrl ?? null,
    price: Number(product?.price ?? 0),
    quantity: item.quantity,
    subtotal: Number(product?.price ?? 0) * item.quantity,
    inStock: (product?.stockQuantity ?? 0) > 0,
  }));

  const totalPrice = formattedItems.reduce((sum, i) => sum + i.subtotal, 0);

  return {
    id: cartId,
    items: formattedItems,
    totalItems: formattedItems.reduce((sum, i) => sum + i.quantity, 0),
    totalPrice,
  };
}

// Get cart
router.get("/", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const cart = await getOrCreateCart(userId!);
    res.json(await buildCartResponse(cart.id));
  } catch (err) {
    req.log.error({ err }, "Error fetching cart");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Add to cart
router.post("/items", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const { productId, quantity = 1 } = req.body;
  if (!productId) {
    res.status(400).json({ error: "productId is required" });
    return;
  }
  try {
    const cart = await getOrCreateCart(userId!);
    const existing = await db.select().from(cartItemsTable)
      .where(and(eq(cartItemsTable.cartId, cart.id), eq(cartItemsTable.productId, productId)))
      .limit(1);

    if (existing.length) {
      await db.update(cartItemsTable)
        .set({ quantity: existing[0].quantity + quantity })
        .where(eq(cartItemsTable.id, existing[0].id));
    } else {
      await db.insert(cartItemsTable).values({ cartId: cart.id, productId, quantity });
    }

    res.json(await buildCartResponse(cart.id));
  } catch (err) {
    req.log.error({ err }, "Error adding to cart");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update cart item
router.put("/items/:cartItemId", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const cartItemId = parseInt(req.params.cartItemId);
  const { quantity } = req.body;
  try {
    const cart = await getOrCreateCart(userId!);
    if (quantity <= 0) {
      await db.delete(cartItemsTable).where(eq(cartItemsTable.id, cartItemId));
    } else {
      await db.update(cartItemsTable).set({ quantity }).where(eq(cartItemsTable.id, cartItemId));
    }
    res.json(await buildCartResponse(cart.id));
  } catch (err) {
    req.log.error({ err }, "Error updating cart item");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Remove cart item
router.delete("/items/:cartItemId", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const cartItemId = parseInt(req.params.cartItemId);
  try {
    const cart = await getOrCreateCart(userId!);
    await db.delete(cartItemsTable).where(eq(cartItemsTable.id, cartItemId));
    res.json(await buildCartResponse(cart.id));
  } catch (err) {
    req.log.error({ err }, "Error removing cart item");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Clear cart
router.delete("/", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const cart = await getOrCreateCart(userId!);
    await db.delete(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Error clearing cart");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
