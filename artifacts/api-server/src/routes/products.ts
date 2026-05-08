import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, categoriesTable, usersTable, reviewsTable } from "@workspace/db";
import { eq, and, gte, lte, like, or, desc, asc, sql, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { getAuth } from "@clerk/express";

const router = Router();

// List/search products
router.get("/", async (req, res) => {
  try {
    const {
      search, categoryId, minPrice, maxPrice, minRating,
      sortBy = "newest", page = "1", limit = "20", sellerId,
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [eq(productsTable.isActive, true)];
    if (categoryId) conditions.push(eq(productsTable.categoryId, parseInt(categoryId)));
    if (minPrice) conditions.push(gte(productsTable.price, minPrice));
    if (maxPrice) conditions.push(lte(productsTable.price, maxPrice));
    if (sellerId) conditions.push(eq(productsTable.sellerId, sellerId));
    if (search) {
      conditions.push(or(
        like(productsTable.name, `%${search}%`),
        like(productsTable.description, `%${search}%`)
      )!);
    }
    if (minRating) {
      conditions.push(gte(productsTable.averageRating, minRating));
    }

    let orderBy;
    switch (sortBy) {
      case "price_asc": orderBy = asc(productsTable.price); break;
      case "price_desc": orderBy = desc(productsTable.price); break;
      case "rating": orderBy = desc(productsTable.averageRating); break;
      default: orderBy = desc(productsTable.createdAt);
    }

    const [rows, totalResult] = await Promise.all([
      db.select({
        product: productsTable,
        categoryName: categoriesTable.name,
        sellerName: usersTable.fullName,
      })
        .from(productsTable)
        .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
        .leftJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
        .where(and(...conditions))
        .orderBy(orderBy)
        .limit(limitNum)
        .offset(offset),
      db.select({ count: count() }).from(productsTable).where(and(...conditions)),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      data: rows.map(r => formatProduct(r)),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing products");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Featured products
router.get("/featured", async (req, res) => {
  try {
    const rows = await db.select({
      product: productsTable,
      categoryName: categoriesTable.name,
      sellerName: usersTable.fullName,
    })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .leftJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
      .where(eq(productsTable.isActive, true))
      .orderBy(desc(productsTable.averageRating))
      .limit(12);

    res.json(rows.map(r => formatProduct(r)));
  } catch (err) {
    req.log.error({ err }, "Error fetching featured products");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create product
router.post("/", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const { name, description, price, stockQuantity, categoryId, imageUrl, images } = req.body;
    if (!name || !description || !price || !categoryId) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    const inserted = await db.insert(productsTable).values({
      name, description,
      price: String(price),
      stockQuantity: stockQuantity ?? 0,
      categoryId: parseInt(categoryId),
      sellerId: userId!,
      imageUrl: imageUrl ?? null,
      images: images ?? [],
    }).returning();

    const row = await db.select({
      product: productsTable,
      categoryName: categoriesTable.name,
      sellerName: usersTable.fullName,
    })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .leftJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
      .where(eq(productsTable.id, inserted[0].id))
      .limit(1);

    res.status(201).json(formatProduct(row[0]));
  } catch (err) {
    req.log.error({ err }, "Error creating product");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get product by ID
router.get("/:productId", async (req, res) => {
  const productId = parseInt(req.params.productId);
  try {
    const row = await db.select({
      product: productsTable,
      categoryName: categoriesTable.name,
      sellerName: usersTable.fullName,
    })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .leftJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
      .where(eq(productsTable.id, productId))
      .limit(1);

    if (!row.length) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const reviews = await db.select({
      review: reviewsTable,
      customerName: usersTable.fullName,
      customerAvatarUrl: usersTable.avatarUrl,
    })
      .from(reviewsTable)
      .leftJoin(usersTable, eq(reviewsTable.customerId, usersTable.id))
      .where(eq(reviewsTable.productId, productId))
      .orderBy(desc(reviewsTable.createdAt))
      .limit(5);

    const product = formatProduct(row[0]);
    res.json({
      ...product,
      variations: [],
      recentReviews: reviews.map(r => ({
        id: r.review.id,
        productId: r.review.productId,
        customerId: r.review.customerId,
        customerName: r.customerName ?? "Anonymous",
        customerAvatarUrl: r.customerAvatarUrl ?? null,
        rating: r.review.rating,
        comment: r.review.comment ?? null,
        createdAt: r.review.createdAt,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching product");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update product
router.put("/:productId", requireAuth, async (req, res) => {
  const productId = parseInt(req.params.productId);
  const { userId } = getAuth(req);
  try {
    const { name, description, price, stockQuantity, categoryId, imageUrl, images, isActive } = req.body;
    const updated = await db.update(productsTable).set({
      ...(name && { name }),
      ...(description && { description }),
      ...(price !== undefined && { price: String(price) }),
      ...(stockQuantity !== undefined && { stockQuantity }),
      ...(categoryId && { categoryId }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(images !== undefined && { images }),
      ...(isActive !== undefined && { isActive }),
      updatedAt: new Date(),
    }).where(eq(productsTable.id, productId)).returning();

    if (!updated.length) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const row = await db.select({
      product: productsTable,
      categoryName: categoriesTable.name,
      sellerName: usersTable.fullName,
    })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .leftJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
      .where(eq(productsTable.id, productId))
      .limit(1);

    res.json(formatProduct(row[0]));
  } catch (err) {
    req.log.error({ err }, "Error updating product");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete product
router.delete("/:productId", requireAuth, async (req, res) => {
  const productId = parseInt(req.params.productId);
  try {
    await db.update(productsTable).set({ isActive: false }).where(eq(productsTable.id, productId));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Error deleting product");
    res.status(500).json({ error: "Internal server error" });
  }
});

function formatProduct(r: { product: typeof productsTable.$inferSelect; categoryName: string | null; sellerName: string | null }) {
  const p = r.product;
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price: Number(p.price),
    stockQuantity: p.stockQuantity,
    imageUrl: p.imageUrl ?? null,
    images: (p.images as string[]) ?? [],
    averageRating: Number(p.averageRating),
    reviewCount: p.reviewCount,
    categoryId: p.categoryId,
    categoryName: r.categoryName ?? "",
    sellerId: p.sellerId,
    sellerName: r.sellerName ?? "",
    isActive: p.isActive,
    createdAt: p.createdAt,
  };
}

export { formatProduct };
export default router;
