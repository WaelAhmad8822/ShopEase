/**
 * Order tracking critical flow.
 *
 * API responses are mocked via page.route() so the tests run without a live
 * API server while still exercising real browser interactions end-to-end:
 * - A "found" order shows the order number, status, and status history.
 * - A "not found" order shows the error state.
 * - All form interactions (input, submit button) are tested for real.
 */
import { test, expect } from "@playwright/test";
import { gotoAndDismissOverlay } from "./helpers";

const MOCK_ORDER = {
  orderNumber: "SE-1234567890-001",
  status: "delivered",
  statusHistory: [
    { status: "delivered", note: "Package delivered successfully", createdAt: "2024-06-01T14:00:00Z" },
    { status: "shipped", note: "Package shipped", createdAt: "2024-05-30T09:00:00Z" },
    { status: "confirmed", note: "Order confirmed", createdAt: "2024-05-29T11:00:00Z" },
  ],
};

/**
 * Mock the /api/orders/track/:orderNumber endpoint.
 * The URL uses a path param (not a query param), so we extract the last path
 * segment to match against the expected order number.
 */
async function mockTrackOrder(
  page: import("@playwright/test").Page,
  orderNumber: string,
  response: object | null
) {
  await page.route(`**/api/orders/track/**`, (route) => {
    const url = new URL(route.request().url());
    const segments = url.pathname.split("/").filter(Boolean);
    const pathOrderNumber = segments[segments.length - 1];

    if (pathOrderNumber === orderNumber && response !== null) {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    } else {
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ message: "Order not found" }),
      });
    }
  });
}

test.describe("Order tracking flow", () => {
  test("track page renders heading and order number search form", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/track");

    await expect(page.getByRole("heading", { name: /track your order/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByPlaceholder(/SE-/i)).toBeVisible();
    await expect(page.getByText(/enter your order number/i)).toBeVisible();
  });

  test("track submit button is disabled when the input is empty", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/track");

    await expect(page.locator('button[type="submit"]')).toBeDisabled();
  });

  test("track submit button is enabled after entering an order number", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/track");

    await page.getByPlaceholder(/SE-/i).fill("SE-1234567890-001");

    await expect(page.locator('button[type="submit"]')).toBeEnabled();
  });

  test("searching for a valid order number shows the order details", async ({ page }) => {
    await mockTrackOrder(page, MOCK_ORDER.orderNumber, MOCK_ORDER);
    await gotoAndDismissOverlay(page, "/track");

    await page.getByPlaceholder(/SE-/i).fill(MOCK_ORDER.orderNumber);
    await page.locator('button[type="submit"]').click();

    await expect(page.getByText(MOCK_ORDER.orderNumber)).toBeVisible({ timeout: 10000 });
    // Status badge (capitalized): use the heading+section pattern to avoid
    // strict-mode conflict with multiple "delivered" text nodes on the page.
    await expect(page.getByRole("heading", { name: /status history/i })).toBeVisible();
    await expect(page.getByText(/package delivered successfully/i)).toBeVisible();
  });

  test("searching for a non-existent order number shows Order not found", async ({ page }) => {
    await mockTrackOrder(page, "SE-0000000000-000", null);
    await gotoAndDismissOverlay(page, "/track");

    await page.getByPlaceholder(/SE-/i).fill("SE-0000000000-000");
    await page.locator('button[type="submit"]').click();

    await expect(page.getByText(/order not found/i)).toBeVisible({ timeout: 10000 });
  });

  test("navigating to /track with orderNumber query param pre-fills the search input", async ({ page }) => {
    await mockTrackOrder(page, MOCK_ORDER.orderNumber, MOCK_ORDER);
    await gotoAndDismissOverlay(page, `/track?orderNumber=${MOCK_ORDER.orderNumber}`);

    await expect(page.getByPlaceholder(/SE-/i)).toHaveValue(MOCK_ORDER.orderNumber);
  });

  test("Track Your Order nav link navigates to /track", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/");

    await page.getByRole("link", { name: /track your order/i }).click();

    await expect(page).toHaveURL(/\/track/);
    await expect(page.getByRole("heading", { name: /track your order/i })).toBeVisible({ timeout: 10000 });
  });

  test("a found order shows all status history entries", async ({ page }) => {
    await mockTrackOrder(page, MOCK_ORDER.orderNumber, MOCK_ORDER);
    await gotoAndDismissOverlay(page, "/track");

    await page.getByPlaceholder(/SE-/i).fill(MOCK_ORDER.orderNumber);
    await page.locator('button[type="submit"]').click();

    for (const entry of MOCK_ORDER.statusHistory) {
      await expect(page.getByText(entry.note)).toBeVisible({ timeout: 10000 });
    }
  });
});
