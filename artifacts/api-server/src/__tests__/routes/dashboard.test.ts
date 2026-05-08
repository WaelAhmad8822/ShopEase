import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockOrder = {
  id: 1, orderNumber: "SE-001", customerId: "test-user-id",
  status: "delivered", paymentMethod: "cash_on_delivery",
  deliveryAddress: { street: "1 St", district: "D", city: "Cairo", phone: "01099999999" },
  subtotal: "100.00", deliveryFee: "30.00", total: "130.00", note: null,
  createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  updatedAt: new Date(),
};

const mockProduct = { id: 1, name: "Widget", stockQuantity: 10, isActive: true, sellerId: "test-user-id" };

const mockOrderItem = {
  orderId: 1, productId: 1, productName: "Widget",
  productImageUrl: null, subtotal: "100.00", quantity: 1,
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Dashboard Routes", () => {
  describe("GET /api/dashboard/summary", () => {
    it("returns zero stats when seller has no products", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/summary");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        totalRevenue: 0,
        totalOrders: 0,
        ordersByStatus: expect.any(Object),
        topProducts: [],
        revenueChart: [],
      });
    });

    it("returns summary data when seller has products", async () => {
      mockDb.select
        .mockReturnValueOnce(q([{ id: 1 }]))
        .mockReturnValueOnce(q([mockOrderItem]))
        .mockReturnValueOnce(q([mockOrder]));

      const res = await request(app).get("/api/dashboard/summary?period=30d");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        totalRevenue: expect.any(Number),
        totalOrders: expect.any(Number),
        ordersByStatus: expect.any(Object),
        topProducts: expect.any(Array),
        revenueChart: expect.any(Array),
      });
    });

    it("returns summary for 7d period", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/summary?period=7d");

      expect(res.status).toBe(200);
      expect(res.body.revenueChart).toEqual([]);
    });

    it("returns summary for 1y period", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/summary?period=1y");

      expect(res.status).toBe(200);
      expect(res.body.revenueChart).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/dashboard/summary");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/dashboard/orders", () => {
    it("returns empty when seller has no products", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/orders");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ data: [], total: 0 });
    });

    it("returns seller orders when products exist", async () => {
      mockDb.select
        .mockReturnValueOnce(q([{ id: 1 }]))
        .mockReturnValueOnce(q([{ orderId: 1 }]))
        .mockReturnValueOnce(q([mockOrder]));

      const res = await request(app).get("/api/dashboard/orders");

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toMatchObject({ orderNumber: "SE-001" });
    });

    it("returns empty when no orders for seller products", async () => {
      mockDb.select
        .mockReturnValueOnce(q([{ id: 1 }]))
        .mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/orders");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ data: [], total: 0 });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/dashboard/orders");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/dashboard/inventory", () => {
    it("returns inventory with isLowStock flag", async () => {
      const products = [
        { ...mockProduct, stockQuantity: 3 },
        { ...mockProduct, id: 2, stockQuantity: 10 },
      ];
      mockDb.select.mockReturnValueOnce(q(products));

      const res = await request(app).get("/api/dashboard/inventory");

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].isLowStock).toBe(true);
      expect(res.body[1].isLowStock).toBe(false);
    });

    it("marks stock < 5 as low stock", async () => {
      mockDb.select.mockReturnValueOnce(q([{ ...mockProduct, stockQuantity: 4 }]));

      const res = await request(app).get("/api/dashboard/inventory");

      expect(res.status).toBe(200);
      expect(res.body[0].isLowStock).toBe(true);
    });

    it("marks stock >= 5 as not low stock", async () => {
      mockDb.select.mockReturnValueOnce(q([{ ...mockProduct, stockQuantity: 5 }]));

      const res = await request(app).get("/api/dashboard/inventory");

      expect(res.status).toBe(200);
      expect(res.body[0].isLowStock).toBe(false);
    });

    it("returns empty array when seller has no products", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/dashboard/inventory");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/dashboard/inventory");

      expect(res.status).toBe(401);
    });
  });
});
