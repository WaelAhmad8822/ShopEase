import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockUser = {
  id: "test-user-id",
  clerkId: "test-user-id",
  email: "test@example.com",
  fullName: "Test User",
  phone: null,
  role: "customer",
  avatarUrl: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Users Routes", () => {
  describe("POST /api/users/sync", () => {
    it("creates a new user when none exists", async () => {
      mockDb.select.mockReturnValueOnce(q([]));
      mockDb.insert.mockReturnValueOnce(q([mockUser]));

      const res = await request(app)
        .post("/api/users/sync")
        .send({ clerkId: "test-user-id", email: "test@example.com", fullName: "Test User" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ email: "test@example.com", fullName: "Test User" });
    });

    it("updates an existing user on sync", async () => {
      mockDb.select.mockReturnValueOnce(q([mockUser]));
      mockDb.update.mockReturnValueOnce(q([{ ...mockUser, fullName: "Updated Name" }]));

      const res = await request(app)
        .post("/api/users/sync")
        .send({ clerkId: "test-user-id", email: "new@example.com", fullName: "Updated Name" });

      expect(res.status).toBe(200);
      expect(res.body.fullName).toBe("Updated Name");
    });

    it("returns 400 when required fields are missing", async () => {
      const res = await request(app)
        .post("/api/users/sync")
        .send({ clerkId: "test-user-id" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "Missing required fields" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/users/sync")
        .send({ clerkId: "test-user-id", email: "test@example.com", fullName: "Test User" });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/users/me", () => {
    it("returns current user profile", async () => {
      mockDb.select.mockReturnValueOnce(q([mockUser]));

      const res = await request(app).get("/api/users/me");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: "test-user-id",
        email: "test@example.com",
        fullName: "Test User",
        role: "customer",
      });
    });

    it("returns 404 when user not found in DB", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/users/me");

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "User not found" });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).get("/api/users/me");

      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/users/me", () => {
    it("updates user profile fields", async () => {
      const updated = { ...mockUser, fullName: "New Name", phone: "01012345678" };
      mockDb.update.mockReturnValueOnce(q([updated]));

      const res = await request(app)
        .put("/api/users/me")
        .send({ fullName: "New Name", phone: "01012345678" });

      expect(res.status).toBe(200);
      expect(res.body.fullName).toBe("New Name");
      expect(res.body.phone).toBe("01012345678");
    });

    it("returns 404 when user not found", async () => {
      mockDb.update.mockReturnValueOnce(q([]));

      const res = await request(app)
        .put("/api/users/me")
        .send({ fullName: "New Name" });

      expect(res.status).toBe(404);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app).put("/api/users/me").send({ fullName: "X" });

      expect(res.status).toBe(401);
    });
  });
});
