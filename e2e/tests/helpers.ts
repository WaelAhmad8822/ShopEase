import { type Page } from "@playwright/test";

/**
 * Navigate to a URL and ensure any Vite dev-mode runtime error overlays are
 * dismissed. The playwright config already injects a MutationObserver that
 * removes overlay elements as they appear, so this helper primarily just
 * navigates and waits for the DOM to settle.
 */
export async function gotoAndDismissOverlay(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("domcontentloaded");
  // Give React a tick to finish rendering and any overlays to be removed
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// Clerk authentication mocking
// ---------------------------------------------------------------------------

// Timestamps Clerk expects are in SECONDS (Unix epoch).
const NOW_S = Math.floor(Date.now() / 1000);
const FAR_FUTURE_S = NOW_S + 86400 * 365;

/**
 * A minimal structurally-valid JWT payload (not cryptographically signed).
 * Clerk's client-side code decodes the payload for display purposes but does
 * not verify the signature — verification is done server-side via the Clerk API.
 */
const FAKE_JWT =
  "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9" +
  ".eyJzdWIiOiJ1c2VyX21vY2tfc2VsbGVyIiwic2lkIjoic2Vzc19tb2NrIiwiZXhwIjo5OTk5OTk5OTk5fQ" +
  ".fake_signature_not_verified_client_side";

const MOCK_CLERK_CLIENT_RESPONSE = {
  response: {
    id: "client_mock",
    object: "client",
    sessions: [
      {
        id: "sess_mock",
        object: "session",
        status: "active",
        expire_at: FAR_FUTURE_S,
        abandon_at: FAR_FUTURE_S,
        last_active_at: NOW_S,
        user: {
          id: "user_mock_seller",
          object: "user",
          first_name: "Test",
          last_name: "Seller",
          email_addresses: [
            {
              id: "idn_mock",
              object: "email_address",
              email_address: "seller@test.com",
              verification: { status: "verified", strategy: "email_code" },
              linked_to: [],
            },
          ],
          phone_numbers: [],
          external_accounts: [],
          primary_email_address_id: "idn_mock",
          primary_phone_number_id: null,
          primary_web3_wallet_id: null,
          username: null,
          profile_image_url: "",
          image_url: "",
          has_image: false,
          two_factor_enabled: false,
          external_id: null,
          last_sign_in_at: NOW_S,
          created_at: NOW_S,
          updated_at: NOW_S,
          public_metadata: {},
          private_metadata: {},
          unsafe_metadata: {},
          totp_enabled: false,
          backup_code_enabled: false,
          password_enabled: false,
          banned: false,
          locked: false,
          lockout_expires_in_seconds: null,
          verification_attempts_remaining: 100,
          delete_self_enabled: true,
          create_organization_enabled: true,
          last_active_at: NOW_S,
        },
        public_user_data: {
          first_name: "Test",
          last_name: "Seller",
          image_url: "",
          has_image: false,
          identifier: "seller@test.com",
        },
        last_active_organization_id: null,
        actor: null,
        created_at: NOW_S,
        updated_at: NOW_S,
        last_active_token: { jwt: FAKE_JWT },
      },
    ],
    sign_in: null,
    sign_up: null,
    last_active_session_id: "sess_mock",
    created_at: NOW_S,
    updated_at: NOW_S,
  },
};

/**
 * Patch window.fetch via addInitScript so that Clerk's FAPI /v1/client
 * requests always return an active mock session — no real credentials needed.
 *
 * addInitScript runs before ANY page script, which ensures fetch is patched
 * before Clerk's SDK initialises and calls the FAPI. page.route alone is not
 * sufficient because Clerk may start fetching synchronously during module
 * evaluation.
 *
 * Note: Clerk v6 expects timestamps in SECONDS (not milliseconds). Supplying
 * millisecond timestamps causes Clerk to throw "Invalid state" internally.
 */
export async function patchFetchForClerkSignedIn(page: Page) {
  const body = JSON.stringify(MOCK_CLERK_CLIENT_RESPONSE);

  await page.addInitScript((responseBody: string) => {
    const original = window.fetch;
    window.fetch = async function (...args: Parameters<typeof fetch>) {
      const url =
        typeof args[0] === "string"
          ? args[0]
          : args[0] instanceof URL
          ? args[0].toString()
          : (args[0] as Request).url;

      if (url.includes("/v1/client")) {
        return new Response(responseBody, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return original.apply(window, args);
    };
  }, body);
}
