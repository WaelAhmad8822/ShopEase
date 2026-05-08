/**
 * Seller dashboard E2E tests.
 *
 * Covers:
 *  - Unauthenticated access to /seller redirects to /sign-in
 *  - Unauthenticated access to /seller/products redirects to /sign-in
 *  - Authenticated seller dashboard renders expected headings and CTAs
 */
import { test, expect } from "@playwright/test";
import { patchFetchForClerkSignedIn } from "./helpers";

const MOCK_DASHBOARD_SUMMARY = {
  totalRevenue: 12500,
  totalOrders: 75,
  ordersByStatus: { confirmed: 10, processing: 5, shipped: 3, delivered: 50, cancelled: 7 },
  topProducts: [],
  revenueChart: [],
};

test.describe("Seller dashboard flow", () => {
  test("accessing /seller while unauthenticated redirects to /sign-in", async ({ page }) => {
    await page.goto("/seller");

    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });

  test("accessing /seller/products while unauthenticated redirects to /sign-in", async ({ page }) => {
    await page.goto("/seller/products");

    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });

  test("seller dashboard renders expected headings and CTAs when accessed", async ({ page }) => {
    await patchFetchForClerkSignedIn(page);

    await page.route("**/api/dashboard/summary**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_DASHBOARD_SUMMARY),
      })
    );

    await page.goto("/seller");
    await page.waitForLoadState("domcontentloaded");

    await expect(
      page.getByRole("heading", { name: /seller dashboard/i })
    ).toBeVisible({ timeout: 15000 });

    await expect(page.getByRole("link", { name: /manage products/i })).toBeVisible({
      timeout: 8000,
    });
    await expect(page.getByRole("link", { name: /view orders/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /check inventory/i })).toBeVisible();
  });
});
