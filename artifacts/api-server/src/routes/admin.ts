import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, productsTable, ordersTable, categoriesTable } from "@workspace/db";
import { eq, count, sum, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// Admin stats
router.get("/stats", requireAuth, async (req, res) => {
  try {
    const [users, sellers, products, orders, recentOrders] = await Promise.all([
      db.select({ count: count() }).from(usersTable),
      db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "seller")),
      db.select({ count: count() }).from(productsTable),
      db.select({ count: count(), revenue: sum(ordersTable.total) }).from(ordersTable),
      db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5),
    ]);

    res.json({
      totalUsers: Number(users[0]?.count ?? 0),
      totalSellers: Number(sellers[0]?.count ?? 0),
      totalProducts: Number(products[0]?.count ?? 0),
      totalOrders: Number(orders[0]?.count ?? 0),
      totalRevenue: Number(orders[0]?.revenue ?? 0),
      recentOrders: recentOrders.map(o => ({
        id: o.id, orderNumber: o.orderNumber, status: o.status,
        paymentMethod: o.paymentMethod, deliveryAddress: o.deliveryAddress,
        subtotal: Number(o.subtotal), deliveryFee: Number(o.deliveryFee),
        total: Number(o.total), createdAt: o.createdAt, updatedAt: o.updatedAt,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching admin stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin list users
router.get("/users", requireAuth, async (req, res) => {
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = 20;
  const offset = (page - 1) * limit;
  const { role } = req.query as { role?: string };

  try {
    const conditions = role ? [eq(usersTable.role, role as "customer" | "seller" | "admin")] : [];
    const [rows, totalResult] = await Promise.all([
      db.select().from(usersTable)
        .where(conditions.length ? conditions[0] : undefined)
        .orderBy(desc(usersTable.createdAt))
        .limit(limit).offset(offset),
      db.select({ count: count() }).from(usersTable)
        .where(conditions.length ? conditions[0] : undefined),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      data: rows.map(u => ({
        id: u.id, clerkId: u.clerkId, email: u.email,
        fullName: u.fullName, phone: u.phone ?? null, role: u.role,
        avatarUrl: u.avatarUrl ?? null, createdAt: u.createdAt,
      })),
      total, page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing users");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update user role
router.put("/users/:userId/role", requireAuth, async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;
  if (!["customer", "seller", "admin"].includes(role)) {
    res.status(400).json({ error: "Invalid role" });
    return;
  }
  try {
    const updated = await db.update(usersTable)
      .set({ role, updatedAt: new Date() })
      .where(eq(usersTable.id, userId))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const u = updated[0];
    res.json({
      id: u.id, clerkId: u.clerkId, email: u.email,
      fullName: u.fullName, phone: u.phone ?? null, role: u.role,
      avatarUrl: u.avatarUrl ?? null, createdAt: u.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "Error updating user role");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin list orders
router.get("/orders", requireAuth, async (req, res) => {
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = 20;
  const offset = (page - 1) * limit;

  try {
    const [rows, totalResult] = await Promise.all([
      db.select().from(ordersTable)
        .orderBy(desc(ordersTable.createdAt))
        .limit(limit).offset(offset),
      db.select({ count: count() }).from(ordersTable),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      data: rows.map(o => ({
        id: o.id, orderNumber: o.orderNumber, status: o.status,
        paymentMethod: o.paymentMethod, deliveryAddress: o.deliveryAddress,
        subtotal: Number(o.subtotal), deliveryFee: Number(o.deliveryFee),
        total: Number(o.total), createdAt: o.createdAt, updatedAt: o.updatedAt,
      })),
      total, page, limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing admin orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin list products
router.get("/products", requireAuth, async (req, res) => {
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = 20;
  const offset = (page - 1) * limit;

  try {
    const [rows, totalResult] = await Promise.all([
      db.select().from(productsTable)
        .orderBy(desc(productsTable.createdAt))
        .limit(limit).offset(offset),
      db.select({ count: count() }).from(productsTable),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      data: rows.map(p => ({
        id: p.id, name: p.name, description: p.description,
        price: Number(p.price), stockQuantity: p.stockQuantity,
        imageUrl: p.imageUrl ?? null, images: p.images ?? [],
        averageRating: Number(p.averageRating), reviewCount: p.reviewCount,
        categoryId: p.categoryId, categoryName: "", sellerId: p.sellerId, sellerName: "",
        isActive: p.isActive, createdAt: p.createdAt,
      })),
      total, page, limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing admin products");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
