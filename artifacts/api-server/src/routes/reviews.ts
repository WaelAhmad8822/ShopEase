import { Router } from "express";
import { db } from "@workspace/db";
import { reviewsTable, productsTable, ordersTable, orderItemsTable, usersTable } from "@workspace/db";
import { eq, and, avg, count, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { getAuth } from "@clerk/express";

const router = Router();

// List product reviews
router.get("/products/:productId/reviews", async (req, res) => {
  const productId = parseInt(req.params.productId);
  const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
  const limit = 20;
  const offset = (page - 1) * limit;

  try {
    const [rows, totalResult, avgResult] = await Promise.all([
      db.select({
        review: reviewsTable,
        customerName: usersTable.fullName,
        customerAvatarUrl: usersTable.avatarUrl,
      })
        .from(reviewsTable)
        .leftJoin(usersTable, eq(reviewsTable.customerId, usersTable.id))
        .where(eq(reviewsTable.productId, productId))
        .orderBy(desc(reviewsTable.createdAt))
        .limit(limit).offset(offset),
      db.select({ count: count() }).from(reviewsTable).where(eq(reviewsTable.productId, productId)),
      db.select({ avg: avg(reviewsTable.rating) }).from(reviewsTable).where(eq(reviewsTable.productId, productId)),
    ]);

    res.json({
      data: rows.map(r => ({
        id: r.review.id,
        productId: r.review.productId,
        customerId: r.review.customerId,
        customerName: r.customerName ?? "Anonymous",
        customerAvatarUrl: r.customerAvatarUrl ?? null,
        rating: r.review.rating,
        comment: r.review.comment ?? null,
        createdAt: r.review.createdAt,
      })),
      total: Number(totalResult[0]?.count ?? 0),
      page,
      averageRating: Number(avgResult[0]?.avg ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Error listing reviews");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create review
router.post("/products/:productId/reviews", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const productId = parseInt(req.params.productId);
  const { rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }

  try {
    const review = await db.insert(reviewsTable).values({
      productId,
      customerId: userId!,
      rating,
      comment: comment ?? null,
    }).returning();

    // Recalculate average rating
    const avgResult = await db.select({ avg: avg(reviewsTable.rating), cnt: count() })
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, productId));

    await db.update(productsTable).set({
      averageRating: String(Number(avgResult[0]?.avg ?? 0).toFixed(2)),
      reviewCount: Number(avgResult[0]?.cnt ?? 0),
    }).where(eq(productsTable.id, productId));

    const customer = await db.select().from(usersTable).where(eq(usersTable.id, userId!)).limit(1);

    res.status(201).json({
      id: review[0].id,
      productId: review[0].productId,
      customerId: review[0].customerId,
      customerName: customer[0]?.fullName ?? "Anonymous",
      customerAvatarUrl: customer[0]?.avatarUrl ?? null,
      rating: review[0].rating,
      comment: review[0].comment ?? null,
      createdAt: review[0].createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "Error creating review");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete review (admin only)
router.delete("/reviews/:reviewId", requireAuth, async (req, res) => {
  const reviewId = parseInt(req.params.reviewId);
  try {
    const review = await db.select().from(reviewsTable).where(eq(reviewsTable.id, reviewId)).limit(1);
    if (!review.length) {
      res.status(404).json({ error: "Review not found" });
      return;
    }

    await db.delete(reviewsTable).where(eq(reviewsTable.id, reviewId));

    // Recalculate average rating
    const avgResult = await db.select({ avg: avg(reviewsTable.rating), cnt: count() })
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, review[0].productId));

    await db.update(productsTable).set({
      averageRating: String(Number(avgResult[0]?.avg ?? 0).toFixed(2)),
      reviewCount: Number(avgResult[0]?.cnt ?? 0),
    }).where(eq(productsTable.id, review[0].productId));

    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Error deleting review");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
