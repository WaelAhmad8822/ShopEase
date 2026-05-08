/**
 * Add-to-cart → checkout critical flow.
 *
 * API responses are mocked via page.route() so the tests run without a live
 * API server while still exercising real browser interactions end-to-end.
 */
import { test, expect } from "@playwright/test";
import { gotoAndDismissOverlay } from "./helpers";

const MOCK_PRODUCT = {
  id: 1,
  name: "Handmade Ceramic Mug",
  price: 150,
  imageUrl: null,
  averageRating: 4.8,
  reviewCount: 24,
  categoryName: "Crafts",
  sellerName: "Cairo Artisans",
  stockQuantity: 10,
  slug: "handmade-ceramic-mug",
  description: "A beautiful handmade ceramic mug",
};

const MOCK_CATEGORY = { id: 1, name: "Crafts", slug: "crafts", productCount: 5 };

async function mockProductsApi(page: import("@playwright/test").Page) {
  await page.route("**/api/categories**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([MOCK_CATEGORY]),
    })
  );
  // Register the general products route first; Playwright applies routes
  // in LIFO order so the more-specific /featured route (registered last)
  // takes priority for featured requests.
  await page.route("**/api/products**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [MOCK_PRODUCT], total: 1, page: 1, limit: 20, totalPages: 1 }),
    })
  );
  await page.route("**/api/products/featured**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([MOCK_PRODUCT]),
    })
  );
}

test.describe("Add-to-cart and checkout flow", () => {
  test("products page renders product cards from mocked API", async ({ page }) => {
    await mockProductsApi(page);
    await gotoAndDismissOverlay(page, "/products");

    await expect(page.getByRole("heading", { name: /all products/i })).toBeVisible({ timeout: 8000 });
    await expect(page.getByText("Handmade Ceramic Mug")).toBeVisible({ timeout: 8000 });
  });

  test("clicking Add to Cart while unauthenticated redirects to sign-in", async ({ page }) => {
    await mockProductsApi(page);
    await gotoAndDismissOverlay(page, "/products");

    // Product card renders with an "Add" button (ShoppingCart icon, aria name "Add")
    await expect(page.getByText("Handmade Ceramic Mug")).toBeVisible({ timeout: 8000 });
    const addBtn = page.getByRole("button", { name: /^add$/i }).first();
    await expect(addBtn).toBeVisible({ timeout: 8000 });
    await addBtn.click();

    // Unauthenticated users are redirected to sign-in after clicking Add
    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });

  test("home page renders featured product cards from mocked API", async ({ page }) => {
    await mockProductsApi(page);
    await gotoAndDismissOverlay(page, "/");

    await expect(page.getByText(/Shop Direct From/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Handmade Ceramic Mug")).toBeVisible({ timeout: 8000 });
  });

  test("navigating to /cart while unauthenticated shows sign-in prompt", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/cart");

    await expect(page.getByText(/sign in to view your cart/i)).toBeVisible({ timeout: 10000 });
  });

  test("cart sign-in prompt link navigates to /sign-in", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/cart");

    await page.getByRole("link", { name: /sign in/i }).first().click();

    await expect(page).toHaveURL(/sign-in/);
  });

  test("navigating to /checkout without auth redirects to /sign-in", async ({ page }) => {
    await page.goto("/checkout");

    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });

  test("order confirmation page renders Order Placed with the order number", async ({ page }) => {
    await page.goto("/order-confirmation?orderNumber=SE-9999999999-001");

    await expect(page.getByRole("heading", { name: /order placed/i })).toBeVisible({ timeout: 8000 });
    await expect(page.getByText("SE-9999999999-001")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /my orders/i })).toBeVisible();
  });

  test("order confirmation Track Order link navigates to /track with order number", async ({ page }) => {
    const orderNumber = "SE-8888888888-001";
    await page.goto(`/order-confirmation?orderNumber=${orderNumber}`);

    await expect(page.getByRole("heading", { name: /order placed/i })).toBeVisible({ timeout: 8000 });

    // Use main to avoid collisions with the nav and footer "Track Order" links
    const trackLink = page.getByRole("main").getByRole("link", { name: /track order/i });
    await trackLink.click();

    await expect(page).toHaveURL(new RegExp(`track.*${orderNumber}`));
  });

  test("products page search input accepts text", async ({ page }) => {
    await mockProductsApi(page);
    await gotoAndDismissOverlay(page, "/products");

    const searchInput = page.getByPlaceholder(/search products/i);
    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill("handmade");

    await expect(searchInput).toHaveValue("handmade");
  });

  test("products page filter panel toggles open and closed", async ({ page }) => {
    await mockProductsApi(page);
    await gotoAndDismissOverlay(page, "/products");

    const filtersBtn = page.getByRole("button", { name: /filters/i });
    await expect(filtersBtn).toBeVisible({ timeout: 8000 });
    await filtersBtn.click();

    await expect(page.getByText(/min price/i)).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/max price/i)).toBeVisible();

    await filtersBtn.click();
    await expect(page.getByText(/min price/i)).not.toBeVisible();
  });
});
