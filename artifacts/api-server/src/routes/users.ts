import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// Sync Clerk user to DB
router.post("/sync", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const { clerkId, email, fullName, avatarUrl, role } = req.body;

  if (!clerkId || !email || !fullName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  try {
    const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(usersTable)
        .set({ email, fullName, avatarUrl: avatarUrl ?? null, updatedAt: new Date() })
        .where(eq(usersTable.clerkId, clerkId))
        .returning();
      res.json(toProfile(updated[0]));
    } else {
      const inserted = await db.insert(usersTable).values({
        id: clerkId,
        clerkId,
        email,
        fullName,
        avatarUrl: avatarUrl ?? null,
        role: (role as "customer" | "seller" | "admin") ?? "customer",
      }).returning();
      res.json(toProfile(inserted[0]));
    }
  } catch (err) {
    req.log.error({ err }, "Error syncing user");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get current user
router.get("/me", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const user = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId!)).limit(1);
    if (!user.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(toProfile(user[0]));
  } catch (err) {
    req.log.error({ err }, "Error fetching user");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update current user
router.put("/me", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const { fullName, phone } = req.body;
  try {
    const updated = await db
      .update(usersTable)
      .set({ ...(fullName && { fullName }), ...(phone !== undefined && { phone }), updatedAt: new Date() })
      .where(eq(usersTable.clerkId, userId!))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(toProfile(updated[0]));
  } catch (err) {
    req.log.error({ err }, "Error updating user");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Self-promote to seller role (open self-service for now)
router.post("/me/become-seller", requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  try {
    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkId, userId!))
      .limit(1);
    if (!existing.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    // Never downgrade an admin; if already a seller, no-op.
    if (existing[0].role === "admin" || existing[0].role === "seller") {
      res.json(toProfile(existing[0]));
      return;
    }
    const updated = await db
      .update(usersTable)
      .set({ role: "seller", updatedAt: new Date() })
      .where(eq(usersTable.clerkId, userId!))
      .returning();
    res.json(toProfile(updated[0]));
  } catch (err) {
    req.log.error({ err }, "Error promoting user to seller");
    res.status(500).json({ error: "Internal server error" });
  }
});

function toProfile(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    clerkId: u.clerkId,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone ?? null,
    role: u.role,
    avatarUrl: u.avatarUrl ?? null,
    createdAt: u.createdAt,
  };
}

export default router;
