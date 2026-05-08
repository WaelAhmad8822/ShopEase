import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockUser = {
  id: "user-1", clerkId: "user-1", email: "user@example.com", fullName: "Regular User",
  phone: null, role: "customer", avatarUrl: null, createdAt: new Date("2024-01-01"),
};

const mockOrder = {
  id: 1, orderNumber: "SE-001", customerId: "user-1", status: "confirmed",
  paymentMethod: "cash_on_delivery",
  deliveryAddress: { street: "1 St", district: "D", city: "Cairo", phone: "01099999999" },
  subtotal: "99.99", deliveryFee: "30.00", total: "129.99", note: null,
  createdAt: new Date("2024-01-01"), updatedAt: new Date("2024-01-01"),
};

const mockProduct = {
  id: 1, name: "Test Product", description: "Desc", price: "99.99", stockQuantity: 10,
  imageUrl: null, images: [], averageRating: "0", reviewCount: 0,
  categoryId: 1, sellerId: "seller-1", isActive: true, createdAt: new Date("2024-01-01"),
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "admin-user-id" } as ReturnType<typeof getAuth>);
});

describe("Admin Routes", () => {
  describe("GET /api/admin/stats", () => {
    it("returns platform-wide statistics", async () => {
      mockDb.select
        .mockReturnValueOnce(q([{ count: 100 }]))
        .mockReturnValueOnce(q([{ count: 10 }]))
        .mockReturnValueOnce(q([{ count: 50 }]))
        .mockReturnValueOnce(q([{ count: 200, revenue: "15000.00" }]))
        .mockReturnValueOnce(q([mockOrder]));

      const res = await request(app).get("/api/admin/stats");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        totalUsers: 100,
        totalSellers: 10,
        totalProducts: 50,
        totalOrders: 200,
        totalRevenue: 15000,
        recentOrders: expect.any(Array),
      });
    });

    it("returns zeros when platform has no data", async () => {
      mockDb.select
        .mockReturnValueOnce(q([{ count: 0 }]))
        .mockReturnValueOnce(q([{ count: 0 }]))
        .mockReturnValueOnce(q([{ count: 0 }]))
        .mockReturnValueOnce(q([{ count: 0, revenue: null }]))
        .mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/admin/stats");

      expect(res.status).toBe(200);
      expect(res.body.totalRevenue).toBe(0);
      expect(res.body.recentOrders).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/admin/stats");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/admin/users", () => {
    it("returns paginated user list", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockUser]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/admin/users");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        data: expect.any(Array),
        total: 1,
        page: 1,
      });
      expect(res.body.data[0]).toMatchObject({ email: "user@example.com", role: "customer" });
    });

    it("filters users by role", async () => {
      const seller = { ...mockUser, role: "seller" };
      mockDb.select
        .mockReturnValueOnce(q([seller]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/admin/users?role=seller");

      expect(res.status).toBe(200);
      expect(res.body.data[0].role).toBe("seller");
    });

    it("returns empty list when no users", async () => {
      mockDb.select
        .mockReturnValueOnce(q([]))
        .mockReturnValueOnce(q([{ count: 0 }]));

      const res = await request(app).get("/api/admin/users");

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/admin/users");

      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/admin/users/:userId/role", () => {
    it("updates user role to seller", async () => {
      const updatedUser = { ...mockUser, role: "seller" };
      mockDb.update.mockReturnValueOnce(q([updatedUser]));

      const res = await request(app)
        .put("/api/admin/users/user-1/role")
        .send({ role: "seller" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("seller");
    });

    it("updates user role to admin", async () => {
      const adminUser = { ...mockUser, role: "admin" };
      mockDb.update.mockReturnValueOnce(q([adminUser]));

      const res = await request(app)
        .put("/api/admin/users/user-1/role")
        .send({ role: "admin" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("admin");
    });

    it("returns 400 for invalid role", async () => {
      const res = await request(app)
        .put("/api/admin/users/user-1/role")
        .send({ role: "superuser" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Invalid role" });
    });

    it("returns 404 when user not found", async () => {
      mockDb.update.mockReturnValueOnce(q([]));

      const res = await request(app)
        .put("/api/admin/users/unknown-user/role")
        .send({ role: "seller" });

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "User not found" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .put("/api/admin/users/user-1/role")
        .send({ role: "seller" });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/admin/orders", () => {
    it("returns all orders with pagination", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockOrder]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/admin/orders");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        data: expect.any(Array),
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
      expect(res.body.data[0]).toMatchObject({ orderNumber: "SE-001", status: "confirmed" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/admin/orders");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/admin/products", () => {
    it("returns all products with pagination", async () => {
      mockDb.select
        .mockReturnValueOnce(q([mockProduct]))
        .mockReturnValueOnce(q([{ count: 1 }]));

      const res = await request(app).get("/api/admin/products");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        data: expect.any(Array),
        total: 1,
        page: 1,
        limit: 20,
      });
      expect(res.body.data[0]).toMatchObject({ name: "Test Product", price: 99.99 });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/admin/products");

      expect(res.status).toBe(401);
    });
  });
});
