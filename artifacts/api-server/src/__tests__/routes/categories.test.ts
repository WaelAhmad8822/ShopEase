import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../app";
import { mockDb, q, resetMocks } from "../helpers/mockDb";
import { getAuth } from "@clerk/express";

const mockCategory = {
  id: 1,
  name: "Electronics",
  slug: "electronics",
  imageUrl: null,
  productCount: 5,
};

beforeEach(() => {
  resetMocks();
  vi.mocked(getAuth).mockReturnValue({ userId: "test-user-id" } as ReturnType<typeof getAuth>);
});

describe("Categories Routes", () => {
  describe("GET /api/categories", () => {
    it("returns list of categories with product counts", async () => {
      mockDb.select.mockReturnValueOnce(q([mockCategory]));

      const res = await request(app).get("/api/categories");

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toMatchObject({ id: 1, name: "Electronics", slug: "electronics" });
    });

    it("returns empty array when no categories", async () => {
      mockDb.select.mockReturnValueOnce(q([]));

      const res = await request(app).get("/api/categories");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe("POST /api/categories", () => {
    it("creates a new category", async () => {
      const newCat = { id: 2, name: "Clothing", slug: "clothing", imageUrl: null };
      mockDb.insert.mockReturnValueOnce(q([newCat]));

      const res = await request(app)
        .post("/api/categories")
        .send({ name: "Clothing", slug: "clothing" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: "Clothing", slug: "clothing", productCount: 0 });
    });

    it("returns 400 when name is missing", async () => {
      const res = await request(app)
        .post("/api/categories")
        .send({ slug: "clothing" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "name and slug are required" });
    });

    it("returns 400 when slug is missing", async () => {
      const res = await request(app)
        .post("/api/categories")
        .send({ name: "Clothing" });

      expect(res.status).toBe(400);
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getAuth).mockReturnValueOnce({ userId: null } as ReturnType<typeof getAuth>);

      const res = await request(app)
        .post("/api/categories")
        .send({ name: "Clothing", slug: "clothing" });

      expect(res.status).toBe(401);
    });
  });
});
