import { vi } from "vitest";
import { db } from "@workspace/db";

export const mockDb = db as {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

export function q(resolveWith: unknown = []) {
  const chain: Record<string, unknown> = {};
  for (const m of ["from","leftJoin","where","groupBy","orderBy","limit","offset","returning","values","set"]) {
    chain[m] = vi.fn(() => chain);
  }
  chain.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
    Promise.resolve(resolveWith).then(resolve, reject);
  return chain as unknown as ReturnType<typeof db.select>;
}

export function resetMocks() {
  vi.clearAllMocks();
  mockDb.select.mockImplementation(() => q([]));
  mockDb.insert.mockImplementation(() => q([]));
  mockDb.update.mockImplementation(() => q([]));
  mockDb.delete.mockImplementation(() => q());
}
