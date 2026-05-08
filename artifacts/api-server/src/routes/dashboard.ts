import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable, orderItemsTable, productsTable, usersTable
} from "@workspace/db";
import { eq, and, gte, sum, count, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { getAuth } from "@clerk/express";

const router = Router();

// Seller dashboard summary
router.get("/summary", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const period = (req.query.period as string) ?? "30d";

  const now = new Date();
  let startDate: Date;
  if (period === "7d") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "1y") {
    startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
  } else {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  try {
    // Get seller's products
    const sellerProducts = await db.select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.sellerId, userId!));

    const productIds = sellerProducts.map(p => p.id);

    if (!productIds.length) {
      res.json({
        totalRevenue: 0,
        totalOrders: 0,
        ordersByStatus: { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 },
        topProducts: [],
        revenueChart: [],
      });
      return;
    }

    // Orders containing seller's products
    const sellerOrderItems = await db.select({
      orderId: orderItemsTable.orderId,
      productId: orderItemsTable.productId,
      productName: orderItemsTable.productName,
      productImageUrl: orderItemsTable.productImageUrl,
      subtotal: orderItemsTable.subtotal,
      quantity: orderItemsTable.quantity,
    }).from(orderItemsTable)
      .where(sql`${orderItemsTable.productId} = ANY(${sql.raw(`ARRAY[${productIds.join(",")}]::integer[]`)})`);

    const sellerOrderIds = [...new Set(sellerOrderItems.map(i => i.orderId))];

    let sellerOrders: (typeof ordersTable.$inferSelect)[] = [];
    if (sellerOrderIds.length > 0) {
      sellerOrders = await db.select().from(ordersTable)
        .where(sql`${ordersTable.id} = ANY(${sql.raw(`ARRAY[${sellerOrderIds.join(",")}]::integer[]`)}) AND ${ordersTable.createdAt} >= ${startDate.toISOString()}`);
    }

    const totalRevenue = sellerOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const ordersByStatus = { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const o of sellerOrders) {
      ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;
    }

    // Top products
    const productSales: Record<number, { productId: number; productName: string; imageUrl: string | null; totalSold: number; revenue: number }> = {};
    for (const item of sellerOrderItems) {
      if (!productSales[item.productId]) {
        productSales[item.productId] = { productId: item.productId, productName: item.productName, imageUrl: item.productImageUrl, totalSold: 0, revenue: 0 };
      }
      productSales[item.productId].totalSold += item.quantity;
      productSales[item.productId].revenue += Number(item.subtotal);
    }
    const topProducts = Object.values(productSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    // Revenue chart (daily)
    const chartData: { date: string; revenue: number; orders: number }[] = [];
    const days = period === "1y" ? 12 : period === "30d" ? 30 : 7;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().split("T")[0];
      const dayOrders = sellerOrders.filter(o => o.createdAt.toISOString().startsWith(dateStr));
      chartData.push({
        date: dateStr,
        revenue: dayOrders.reduce((s, o) => s + Number(o.total), 0),
        orders: dayOrders.length,
      });
    }

    res.json({
      totalRevenue,
      totalOrders: sellerOrders.length,
      ordersByStatus,
      topProducts,
      revenueChart: chartData,
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching dashboard summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

// List seller orders
router.get("/orders", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = Math.min(50, parseInt((req.query.limit as string) ?? "20"));
  const offset = (page - 1) * limit;

  try {
    const sellerProducts = await db.select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.sellerId, userId!));

    const productIds = sellerProducts.map(p => p.id);
    if (!productIds.length) {
      res.json({ data: [], total: 0, page, limit, totalPages: 0 });
      return;
    }

    const orderIds = await db.select({ orderId: orderItemsTable.orderId })
      .from(orderItemsTable)
      .where(sql`${orderItemsTable.productId} = ANY(${sql.raw(`ARRAY[${productIds.join(",")}]::integer[]`)})`);

    const uniqueOrderIds = [...new Set(orderIds.map(o => o.orderId))];
    if (!uniqueOrderIds.length) {
      res.json({ data: [], total: 0, page, limit, totalPages: 0 });
      return;
    }

    const orders = await db.select().from(ordersTable)
      .where(sql`${ordersTable.id} = ANY(${sql.raw(`ARRAY[${uniqueOrderIds.join(",")}]::integer[]`)})`)
      .orderBy(desc(ordersTable.createdAt))
      .limit(limit).offset(offset);

    res.json({
      data: orders.map(o => ({
        id: o.id, orderNumber: o.orderNumber, status: o.status,
        paymentMethod: o.paymentMethod, deliveryAddress: o.deliveryAddress,
        subtotal: Number(o.subtotal), deliveryFee: Number(o.deliveryFee),
        total: Number(o.total), createdAt: o.createdAt, updatedAt: o.updatedAt,
      })),
      total: uniqueOrderIds.length,
      page, limit,
      totalPages: Math.ceil(uniqueOrderIds.length / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing seller orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get inventory
router.get("/inventory", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const products = await db.select().from(productsTable).where(eq(productsTable.sellerId, userId!));
    res.json(products.map(p => ({
      productId: p.id,
      productName: p.name,
      stockQuantity: p.stockQuantity,
      isLowStock: p.stockQuantity < 5,
      isActive: p.isActive,
    })));
  } catch (err) {
    req.log.error({ err }, "Error fetching inventory");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
