import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockCart = { id: 10, userId: "test-user-id" };
const mockProduct = {
  id: 1, name: "Widget", imageUrl: null, price: "25.00", stockQuantity: 5,
};
const mockCartItem = { id: 100, cartId: 10, productId: 1, quantity: 2 };
const mockCartItemRow = { item: mockCartItem, product: mockProduct };

function mockGetOrCreateCart() {
  mockDb.select.mockReturnValueOnce(q([mockCart]));
}

function mockBuildCartResponse(items: unknown[] = [mockCartItemRow]) {
  mockDb.select.mockReturnValueOnce(q(items));
}

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Cart Routes", () => {
  describe("GET /api/cart", () => {
    it("returns cart with items and totals", async () => {
      mockGetOrCreateCart();
      mockBuildCartResponse();

      const res = await request(app).get("/api/cart");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: 10,
        items: expect.any(Array),
        totalItems: expect.any(Number),
        totalPrice: expect.any(Number),
      });
    });

    it("creates a new cart if none exists and returns empty cart", async () => {
      mockDb.select.mockReturnValueOnce(q([]));
      mockDb.insert.mockReturnValueOnce(q([mockCart]));
      mockBuildCartResponse([]);

      const res = await request(app).get("/api/cart");

      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
      expect(res.body.totalItems).toBe(0);
      expect(res.body.totalPrice).toBe(0);
    });

    it("computes totalPrice and totalItems from items", async () => {
      mockGetOrCreateCart();
      mockBuildCartResponse([mockCartItemRow]);

      const res = await request(app).get("/api/cart");

      expect(res.status).toBe(200);
      expect(res.body.totalItems).toBe(2);
      expect(res.body.totalPrice).toBe(50);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/cart");

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/cart/items", () => {
    it("adds a new item to the cart", async () => {
      mockGetOrCreateCart();
      mockDb.select.mockReturnValueOnce(q([]));
      mockDb.insert.mockReturnValueOnce(q([mockCartItem]));
      mockBuildCartResponse([mockCartItemRow]);

      const res = await request(app)
        .post("/api/cart/items")
        .send({ productId: 1, quantity: 2 });

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(1);
    });

    it("increments quantity if item already in cart", async () => {
      mockGetOrCreateCart();
      mockDb.select.mockReturnValueOnce(q([mockCartItem]));
      mockDb.update.mockReturnValueOnce(q([{ ...mockCartItem, quantity: 4 }]));
      mockBuildCartResponse([{ item: { ...mockCartItem, quantity: 4 }, product: mockProduct }]);

      const res = await request(app)
        .post("/api/cart/items")
        .send({ productId: 1, quantity: 2 });

      expect(res.status).toBe(200);
    });

    it("returns 400 when productId is missing", async () => {
      const res = await request(app)
        .post("/api/cart/items")
        .send({ quantity: 1 });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "productId is required" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/cart/items")
        .send({ productId: 1 });

      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/cart/items/:cartItemId", () => {
    it("updates cart item quantity", async () => {
      mockGetOrCreateCart();
      mockDb.update.mockReturnValueOnce(q([{ ...mockCartItem, quantity: 5 }]));
      mockBuildCartResponse([{ item: { ...mockCartItem, quantity: 5 }, product: mockProduct }]);

      const res = await request(app)
        .put("/api/cart/items/100")
        .send({ quantity: 5 });

      expect(res.status).toBe(200);
    });

    it("removes item from cart when quantity is 0", async () => {
      mockGetOrCreateCart();
      mockDb.delete.mockReturnValueOnce(q());
      mockBuildCartResponse([]);

      const res = await request(app)
        .put("/api/cart/items/100")
        .send({ quantity: 0 });

      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
    });

    it("removes item when quantity is negative", async () => {
      mockGetOrCreateCart();
      mockDb.delete.mockReturnValueOnce(q());
      mockBuildCartResponse([]);

      const res = await request(app)
        .put("/api/cart/items/100")
        .send({ quantity: -1 });

      expect(res.status).toBe(200);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).put("/api/cart/items/100").send({ quantity: 1 });

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /api/cart/items/:cartItemId", () => {
    it("removes a specific cart item", async () => {
      mockGetOrCreateCart();
      mockDb.delete.mockReturnValueOnce(q());
      mockBuildCartResponse([]);

      const res = await request(app).delete("/api/cart/items/100");

      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).delete("/api/cart/items/100");

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /api/cart", () => {
    it("clears all cart items and returns 204", async () => {
      mockGetOrCreateCart();
      mockDb.delete.mockReturnValueOnce(q());

      const res = await request(app).delete("/api/cart");

      expect(res.status).toBe(204);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).delete("/api/cart");

      expect(res.status).toBe(401);
    });
  });
});
