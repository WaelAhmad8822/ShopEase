import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./src/__tests__/setup.ts"],
    pool: "forks",
    testTimeout: 10000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "./coverage",
      thresholds: {
        statements: 70,
        branches: 70,
        functions: 60,
        lines: 70,
      },
    },
  },
});
