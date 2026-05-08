import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockReviewRow = {
  review: {
    id: 1, productId: 1, customerId: "test-user-id",
    rating: 5, comment: "Excellent!", createdAt: new Date("2024-01-01"),
  },
  customerName: "Test User",
  customerAvatarUrl: null,
};

const mockReview = {
  id: 1, productId: 1, customerId: "test-user-id",
  rating: 5, comment: "Excellent!", createdAt: new Date("2024-01-01"),
};

const mockCustomer = {
  id: "test-user-id", fullName: "Test User", avatarUrl: null,
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Reviews Routes", () => {
  describe("GET /api/products/:productId/reviews", () => {
    it("returns paginated reviews with averageRating", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockReviewRow]))
        .mockReturnValueOnce(q([{ count: 1 }]))
        .mockReturnValueOnce(q([{ avg: "4.80" }]));

      const res = await request(app).get("/api/products/1/reviews");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        data: expect.any(Array),
        total: 1,
        page: 1,
        averageRating: expect.any(Number),
      });
      expect(res.body.data[0]).toMatchObject({
        rating: 5,
        customerName: "Test User",
      });
    });

    it("returns empty list for product with no reviews", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]))
        .mockReturnValueOnce(q([{ avg: null }]));

      const res = await request(app).get("/api/products/1/reviews");

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.total).toBe(0);
      expect(res.body.averageRating).toBe(0);
    });

    it("uses 'Anonymous' when customerName is null", async () => {
      const anonRow = { ...mockReviewRow, customerName: null };
      mockDb.select
        .mockReturnValueOnce(q([anonRow]))
        .mockReturnValueOnce(q([{ count: 1 }]))
        .mockReturnValueOnce(q([{ avg: "5.00" }]));

      const res = await request(app).get("/api/products/1/reviews");

      expect(res.status).toBe(200);
      expect(res.body.data[0].customerName).toBe("Anonymous");
    });
  });

  describe("POST /api/products/:productId/reviews", () => {
    it("creates a review and recalculates product rating", async () => {
      mockDb.insert.mockReturnValueOnce(q([mockReview]));
      mockDb.select
        .mockReturnValueOnce(q([{ avg: "5.00", cnt: 1 }]))
        .mockReturnValueOnce(q([mockCustomer]));
      mockDb.update.mockReturnValueOnce(q([{ id: 1 }]));

      const res = await request(app)
        .post("/api/products/1/reviews")
        .send({ rating: 5, comment: "Excellent!" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        productId: 1,
        rating: 5,
        comment: "Excellent!",
        customerName: "Test User",
      });
    });

    it("returns 400 when rating is missing", async () => {
      const res = await request(app)
        .post("/api/products/1/reviews")
        .send({ comment: "Nice" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Rating must be between 1 and 5" });
    });

    it("returns 400 when rating is below 1", async () => {
      const res = await request(app)
        .post("/api/products/1/reviews")
        .send({ rating: 0 });

      expect(res.status).toBe(400);
    });

    it("returns 400 when rating is above 5", async () => {
      const res = await request(app)
        .post("/api/products/1/reviews")
        .send({ rating: 6 });

      expect(res.status).toBe(400);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/products/1/reviews")
        .send({ rating: 5 });

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /api/reviews/:reviewId", () => {
    it("deletes review and recalculates product rating", async () => {
      mockDb.select.mockReturnValueOnce(q([mockReview]));
      mockDb.delete.mockReturnValueOnce(q());
      mockDb.select.mockReturnValueOnce(q([{ avg: null, cnt: 0 }]));
      mockDb.update.mockReturnValueOnce(q([{ id: 1 }]));

      const res = await request(app).delete("/api/reviews/1");

      expect(res.status).toBe(204);
    });

    it("returns 404 when review not found", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).delete("/api/reviews/9999");

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "Review not found" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).delete("/api/reviews/1");

      expect(res.status).toBe(401);
    });
  });
});
