/**
 * Sign-in critical flow.
 *
 * Tests navigation to the Clerk-hosted sign-in / sign-up pages and
 * actual form interactions (filling fields, clicking Continue) so that
 * the tests exercise the real authentication UI, not just URL redirects.
 */
import { test, expect } from "@playwright/test";
import { gotoAndDismissOverlay } from "./helpers";

test.describe("Sign-in flow", () => {
  test("home page shows Sign In and Sign Up links for unauthenticated visitors", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/");

    await expect(page.getByRole("link", { name: /sign in/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("link", { name: /sign up/i }).first()).toBeVisible();
  });

  test("clicking Sign In nav link lands on the /sign-in page", async ({ page }) => {
    await gotoAndDismissOverlay(page, "/");

    await page.getByRole("link", { name: /sign in/i }).first().click();

    await expect(page).toHaveURL(/sign-in/);
  });

  test("sign-in page loads the Clerk email / identifier input", async ({ page }) => {
    await page.goto("/sign-in");

    const emailInput = page.locator(
      "input[name='identifier'], input[type='email'], input[name='emailAddress']"
    ).first();
    await expect(emailInput).toBeVisible({ timeout: 15000 });
  });

  test("typing an email in sign-in form and clicking Continue advances the flow", async ({ page }) => {
    await page.goto("/sign-in");

    const emailInput = page.locator(
      "input[name='identifier'], input[type='email'], input[name='emailAddress']"
    ).first();
    await expect(emailInput).toBeVisible({ timeout: 15000 });

    // Use a syntactically-valid but obviously-fake email so Clerk's identifier
    // step accepts it without redirecting to a real OAuth provider's consent
    // screen (which happens for known-good emails on dev instances).
    await emailInput.fill(`e2e-${Date.now()}@example.test`);

    const continueBtn = page.getByRole("button", { name: /continue/i }).first();
    await expect(continueBtn).toBeVisible({ timeout: 5000 });
    await continueBtn.click();

    // After clicking Continue we've left the initial "enter your email" state.
    // Accept any of the valid next states:
    //  - password / verification step rendered (Clerk advanced)
    //  - URL changed away from /sign-in (e.g. external OAuth redirect)
    //  - email input became disabled / hidden during submission
    //  - Clerk surfaced a validation error for the fake email
    await expect
      .poll(
        async () => {
          if (!page.url().includes("/sign-in")) return "navigated";
          const password = await page
            .locator("input[name='password'], input[type='password']:not([aria-hidden='true'])")
            .first()
            .isVisible()
            .catch(() => false);
          if (password) return "password";
          const code = await page
            .locator("input[name='code'], input[autocomplete='one-time-code']")
            .first()
            .isVisible()
            .catch(() => false);
          if (code) return "code";
          const inputDisabled = await emailInput.isDisabled().catch(() => false);
          if (inputDisabled) return "disabled";
          const errorText = await page
            .locator("[role='alert'], .cl-formFieldErrorText, [data-localization-key*='error']")
            .first()
            .isVisible()
            .catch(() => false);
          if (errorText) return "error";
          return "still-on-identifier";
        },
        { timeout: 15000, intervals: [500, 1000, 1500] }
      )
      .not.toBe("still-on-identifier");
  });

  test("sign-up page loads the Clerk registration form", async ({ page }) => {
    await page.goto("/sign-up");

    await expect(page).toHaveURL(/sign-up/);
    await expect(
      page.locator("input[name='emailAddress'], input[type='email'], input[name='identifier']").first()
    ).toBeVisible({ timeout: 15000 });
  });

  test("accessing /checkout while unauthenticated redirects to /sign-in", async ({ page }) => {
    await page.goto("/checkout");

    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });

  test("accessing /orders while unauthenticated redirects to /sign-in", async ({ page }) => {
    await page.goto("/orders");

    await expect(page).toHaveURL(/sign-in/, { timeout: 10000 });
  });
});
