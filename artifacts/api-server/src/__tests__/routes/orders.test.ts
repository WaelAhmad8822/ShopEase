import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const deliveryAddress = {
  street: "123 El-Tahrir St.",
  district: "Zamalek",
  city: "Cairo",
  phone: "01012345678",
};

const mockOrder = {
  id: 1,
  orderNumber: "SE-1234567890-100",
  customerId: "test-user-id",
  status: "confirmed",
  paymentMethod: "cash_on_delivery",
  deliveryAddress,
  subtotal: "99.99",
  deliveryFee: "30.00",
  total: "129.99",
  note: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
};

const mockCart = { id: 10, userId: "test-user-id" };
const mockProduct = { id: 1, name: "Widget", price: "99.99", stockQuantity: 5, imageUrl: null };
const mockCartItem = { id: 100, cartId: 10, productId: 1, quantity: 1 };

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Orders Routes", () => {
  describe("GET /api/orders", () => {
    it("returns paginated list of user orders", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockOrder]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/orders");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ data: expect.any(Array), total: 1, page: 1 });
      expect(res.body.data[0]).toMatchObject({
        orderNumber: "SE-1234567890-100",
        status: "confirmed",
        total: 129.99,
      });
    });

    it("returns empty list when user has no orders", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]));

      const res = await request(app).get("/api/orders");

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/orders");

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/orders", () => {
    it("creates order, deducts stock, and clears cart", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockCart]))
        .mockReturnValueOnce(q([{ item: mockCartItem, product: mockProduct }]));
      mockDb.insert
        .mockReturnValueOnce(q([mockOrder]))
        .mockReturnValueOnce(q([{ id: 1 }]))
        .mockReturnValueOnce(q([{ id: 1 }]));
      mockDb.update.mockReturnValueOnce(q([mockProduct]));
      mockDb.delete.mockReturnValueOnce(q());

      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress, paymentMethod: "cash_on_delivery" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        orderNumber: "SE-1234567890-100",
        status: "confirmed",
        deliveryFee: 30,
      });
    });

    it("returns 400 when delivery address is incomplete", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress: { street: "123 Street" } });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Complete delivery address required" });
    });

    it("returns 400 when cart is empty", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Cart is empty" });
    });

    it("returns 400 when cart items are empty", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockCart]))
        .mockReturnValueOnce(q([]));

      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Cart is empty" });
    });

    it("returns 400 when product is out of stock", async () => {
      const outOfStockProduct = { ...mockProduct, stockQuantity: 0 };
      mockDb.select
        .mockReturnValueOnce(q([mockCart]))
        .mockReturnValueOnce(q([{ item: mockCartItem, product: outOfStockProduct }]));

      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("out of stock");
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/orders")
        .send({ deliveryAddress });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/orders/track/:orderNumber", () => {
    it("returns order tracking info without auth", async () => {
      const mockHistory = [{
        id: 1, orderId: 1, status: "confirmed",
        note: "Order placed", createdAt: new Date("2024-01-01"),
      }];
      mockDb.select
        .mockReturnValueOnce(q([mockOrder]))
        .mockReturnValueOnce(q(mockHistory));

      const res = await request(app).get("/api/orders/track/SE-1234567890-100");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        orderNumber: "SE-1234567890-100",
        status: "confirmed",
        statusHistory: expect.any(Array),
        estimatedDelivery: null,
      });
    });

    it("returns 404 for unknown order number", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/orders/track/UNKNOWN-999");

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "Order not found" });
    });
  });

  describe("GET /api/orders/:orderId", () => {
    it("returns order detail with items and status history", async () => {
      const mockItems = [{ id: 1, orderId: 1, productId: 1, productName: "Widget",
        productImageUrl: null, price: "99.99", quantity: 1, subtotal: "99.99" }];
      const mockHistory = [{ id: 1, orderId: 1, status: "confirmed",
        note: "Placed", createdAt: new Date("2024-01-01") }];
      const mockCustomer = [{ id: "test-user-id", fullName: "Test User" }];

      mockDb.select
        .mockReturnValueOnce(q([mockOrder]))
        .mockReturnValueOnce(q(mockItems))
        .mockReturnValueOnce(q(mockHistory))
        .mockReturnValueOnce(q(mockCustomer));

      const res = await request(app).get("/api/orders/1");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: 1,
        items: expect.any(Array),
        statusHistory: expect.any(Array),
      });
      expect(res.body.items[0]).toMatchObject({ productName: "Widget", price: 99.99 });
    });

    it("returns 404 for non-existent order", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/orders/9999");

      expect(res.status).toBe(404);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/orders/1");

      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/orders/:orderId/status", () => {
    it("updates order status and appends history entry", async () => {
      const updatedOrder = { ...mockOrder, status: "shipped" };
      mockDb.update.mockReturnValueOnce(q([updatedOrder]));
      mockDb.insert.mockReturnValueOnce(q([{ id: 2 }]));

      const res = await request(app)
        .put("/api/orders/1/status")
        .send({ status: "shipped", note: "Out for delivery" });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("shipped");
    });

    it("returns 400 when status is missing", async () => {
      const res = await request(app)
        .put("/api/orders/1/status")
        .send({});

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "status is required" });
    });

    it("returns 404 when order not found", async () => {
      mockDb.update.mockReturnValueOnce(q([]));

      const res = await request(app)
        .put("/api/orders/9999/status")
        .send({ status: "shipped" });

      expect(res.status).toBe(404);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .put("/api/orders/1/status")
        .send({ status: "shipped" });

      expect(res.status).toBe(401);
    });
  });
});
