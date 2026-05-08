import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockProductRow = {
  product: {
    id: 1, name: "Test Product", description: "A great product", price: "99.99",
    stockQuantity: 10, imageUrl: null, images: [], averageRating: "4.50",
    reviewCount: 5, categoryId: 1, sellerId: "test-user-id", isActive: true,
    createdAt: new Date("2024-01-01"), updatedAt: new Date("2024-01-01"),
  },
  categoryName: "Electronics",
  sellerName: "Test Seller",
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Products Routes", () => {
  describe("GET /api/products", () => {
    it("returns paginated product list", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockProductRow]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/products");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ data: expect.any(Array), total: 1, page: 1 });
      expect(res.body.data[0]).toMatchObject({ id: 1, name: "Test Product" });
    });

    it("returns empty list when no products", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]));

      const res = await request(app).get("/api/products");

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it("supports pagination params", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]));

      const res = await request(app).get("/api/products?page=2&limit=5");

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(2);
      expect(res.body.limit).toBe(5);
    });

    it("supports search query param", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockProductRow]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/products?search=Test");

      expect(res.status).toBe(200);
    });

    it("supports price range filter", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]));

      const res = await request(app).get("/api/products?minPrice=10&maxPrice=200");

      expect(res.status).toBe(200);
    });

    it("supports sort by price ascending", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockProductRow]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/products?sortBy=price_asc");

      expect(res.status).toBe(200);
    });

    it("computes totalPages correctly", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 45 }]));

      const res = await request(app).get("/api/products?limit=20");

      expect(res.status).toBe(200);
      expect(res.body.totalPages).toBe(3);
    });
  });

  describe("GET /api/products/featured", () => {
    it("returns up to 12 featured products ordered by rating", async () => {
      mockDb.select.mockReturnValueOnce(q([mockProductRow]));

      const res = await request(app).get("/api/products/featured");

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("returns empty array when no active products", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/products/featured");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe("POST /api/products", () => {
    it("creates a product and returns 201", async () => {
      mockDb.insert.mockReturnValueOnce(q([{ id: 2 }]));
      mockDb.select.mockReturnValueOnce(q([mockProductRow]));

      const res = await request(app)
        .post("/api/products")
        .send({ name: "New Product", description: "Desc", price: "49.99", categoryId: 1 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 1, name: "Test Product" });
    });

    it("returns 400 when required fields missing", async () => {
      const res = await request(app)
        .post("/api/products")
        .send({ name: "Incomplete" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Missing required fields" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/products")
        .send({ name: "New", description: "D", price: "10", categoryId: 1 });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/products/:productId", () => {
    it("returns product with variations and recentReviews", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockProductRow]))
        .mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/products/1");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 1, name: "Test Product", variations: [] });
      expect(res.body.recentReviews).toEqual([]);
    });

    it("returns 404 for non-existent product", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/products/9999");

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "Product not found" });
    });
  });

  describe("PUT /api/products/:productId", () => {
    it("updates product and returns updated data", async () => {
      const updatedRow = { ...mockProductRow, product: { ...mockProductRow.product, name: "Updated" } };
      mockDb.update.mockReturnValueOnce(q([{ id: 1 }]));
      mockDb.select.mockReturnValueOnce(q([updatedRow]));

      const res = await request(app)
        .put("/api/products/1")
        .send({ name: "Updated" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated");
    });

    it("returns 404 when product not found", async () => {
      mockDb.update.mockReturnValueOnce(q([]));

      const res = await request(app)
        .put("/api/products/9999")
        .send({ name: "Updated" });

      expect(res.status).toBe(404);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).put("/api/products/1").send({ name: "X" });

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /api/products/:productId", () => {
    it("soft-deletes product and returns 204", async () => {
      mockDb.update.mockReturnValueOnce(q([{ id: 1 }]));

      const res = await request(app).delete("/api/products/1");

      expect(res.status).toBe(204);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).delete("/api/products/1");

      expect(res.status).toBe(401);
    });
  });
});
