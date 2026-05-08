import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable, orderItemsTable, orderStatusHistoryTable,
  cartItemsTable, cartsTable, productsTable, usersTable
} from "@workspace/db";
import { eq, and, desc, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { getAuth } from "@clerk/express";
import { nanoid } from "nanoid";

const router = Router();

function generateOrderNumber() {
  return `SE-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function formatOrder(o: typeof ordersTable.$inferSelect, customerName?: string) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: o.paymentMethod,
    deliveryAddress: o.deliveryAddress,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.deliveryFee),
    total: Number(o.total),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    ...(customerName && { customerName }),
  };
}

// List my orders
router.get("/", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) ?? "20")));
  const offset = (page - 1) * limit;

  try {
    const [rows, totalResult] = await Promise.all([
      db.select().from(ordersTable)
        .where(eq(ordersTable.customerId, userId!))
        .orderBy(desc(ordersTable.createdAt))
        .limit(limit).offset(offset),
      db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.customerId, userId!)),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      data: rows.map(o => formatOrder(o)),
      total, page, limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create order (checkout)
router.post("/", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const { deliveryAddress, paymentMethod = "cash_on_delivery", note } = req.body;

  if (!deliveryAddress?.street || !deliveryAddress?.city || !deliveryAddress?.district || !deliveryAddress?.phone) {
    res.status(400).json({ error: "Complete delivery address required" });
    return;
  }

  try {
    // Get user cart
    const cart = await db.select().from(cartsTable).where(eq(cartsTable.userId, userId!)).limit(1);
    if (!cart.length) {
      res.status(400).json({ error: "Cart is empty" });
      return;
    }

    const cartItems = await db.select({
      item: cartItemsTable,
      product: productsTable,
    })
      .from(cartItemsTable)
      .leftJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
      .where(eq(cartItemsTable.cartId, cart[0].id));

    if (!cartItems.length) {
      res.status(400).json({ error: "Cart is empty" });
      return;
    }

    // Check stock
    for (const { item, product } of cartItems) {
      if (!product || (product.stockQuantity ?? 0) < item.quantity) {
        res.status(400).json({ error: `Product ${product?.name ?? item.productId} is out of stock` });
        return;
      }
    }

    const DELIVERY_FEE = 30;
    const subtotal = cartItems.reduce((sum, { item, product }) => sum + Number(product?.price ?? 0) * item.quantity, 0);
    const total = subtotal + DELIVERY_FEE;

    // Create order
    const orderNumber = generateOrderNumber();
    const [order] = await db.insert(ordersTable).values({
      orderNumber,
      customerId: userId!,
      status: "confirmed",
      paymentMethod,
      deliveryAddress,
      subtotal: String(subtotal),
      deliveryFee: String(DELIVERY_FEE),
      total: String(total),
      note: note ?? null,
    }).returning();

    // Create order items & deduct stock
    for (const { item, product } of cartItems) {
      await db.insert(orderItemsTable).values({
        orderId: order.id,
        productId: item.productId,
        productName: product?.name ?? "",
        productImageUrl: product?.imageUrl ?? null,
        price: String(product?.price ?? 0),
        quantity: item.quantity,
        subtotal: String(Number(product?.price ?? 0) * item.quantity),
      });
      await db.update(productsTable)
        .set({ stockQuantity: Math.max(0, (product?.stockQuantity ?? 0) - item.quantity) })
        .where(eq(productsTable.id, item.productId));
    }

    // Add status history entry
    await db.insert(orderStatusHistoryTable).values({
      orderId: order.id,
      status: "confirmed",
      note: "Order placed successfully",
    });

    // Clear cart
    await db.delete(cartItemsTable).where(eq(cartItemsTable.cartId, cart[0].id));

    res.status(201).json(formatOrder(order));
  } catch (err) {
    req.log.error({ err }, "Error creating order");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Public order tracking
router.get("/track/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  try {
    const order = await db.select().from(ordersTable).where(eq(ordersTable.orderNumber, orderNumber)).limit(1);
    if (!order.length) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const history = await db.select().from(orderStatusHistoryTable)
      .where(eq(orderStatusHistoryTable.orderId, order[0].id))
      .orderBy(orderStatusHistoryTable.createdAt);

    res.json({
      orderNumber: order[0].orderNumber,
      status: order[0].status,
      statusHistory: history.map(h => ({ status: h.status, createdAt: h.createdAt, note: h.note ?? null })),
      estimatedDelivery: null,
    });
  } catch (err) {
    req.log.error({ err }, "Error tracking order");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get order detail
router.get("/:orderId", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const orderId = parseInt(req.params.orderId);
  try {
    const order = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId)).limit(1);
    if (!order.length) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const [items, history, customer] = await Promise.all([
      db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, orderId)),
      db.select().from(orderStatusHistoryTable)
        .where(eq(orderStatusHistoryTable.orderId, orderId))
        .orderBy(orderStatusHistoryTable.createdAt),
      db.select().from(usersTable).where(eq(usersTable.id, order[0].customerId)).limit(1),
    ]);

    res.json({
      ...formatOrder(order[0], customer[0]?.fullName),
      items: items.map(i => ({
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        productImageUrl: i.productImageUrl ?? null,
        price: Number(i.price),
        quantity: i.quantity,
        subtotal: Number(i.subtotal),
      })),
      statusHistory: history.map(h => ({ status: h.status, createdAt: h.createdAt, note: h.note ?? null })),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching order");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update order status
router.put("/:orderId/status", requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const { status, note } = req.body;
  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }
  try {
    const updated = await db.update(ordersTable)
      .set({ status, updatedAt: new Date() })
      .where(eq(ordersTable.id, orderId))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    await db.insert(orderStatusHistoryTable).values({
      orderId,
      status,
      note: note ?? null,
    });

    res.json(formatOrder(updated[0]));
  } catch (err) {
    req.log.error({ err }, "Error updating order status");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
