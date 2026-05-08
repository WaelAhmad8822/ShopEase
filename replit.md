# ShopEase

A full-stack e-commerce marketplace for Egyptian SMBs — customer storefront, seller dashboard, and admin panel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000/8080)
- `pnpm --filter @workspace/shopease run dev` — run the frontend (Vite, PORT from env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks/Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind v4 + Wouter routing
- API: Express 5, port 8080
- DB: PostgreSQL + Drizzle ORM
- Auth: Clerk (customer/seller/admin roles)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

```
lib/api-spec/openapi.yaml     — source-of-truth API contract
lib/api-zod/src/generated/    — Zod schemas (auto-generated)
lib/api-client-react/src/generated/ — React Query hooks (auto-generated)
lib/db/src/schema/            — Drizzle ORM table definitions
artifacts/api-server/src/routes/ — Express route handlers
artifacts/shopease/src/pages/ — All frontend pages
artifacts/shopease/src/components/ — Layout, ProductCard, etc.
```

## Architecture decisions

- **OpenAPI-first**: All API shapes defined in `openapi.yaml`; Orval generates both React Query hooks and Zod validators
- **Clerk IDs as user PK**: `users.id = clerk_id` — no separate UUID needed
- **Enums in Postgres**: `user_role`, `order_status`, `payment_method` are native PG enums
- **Reviews mounted at root**: The reviews router handles `/products/:id/reviews` paths (mounted at `/` not `/reviews`) to match OpenAPI spec paths
- **Seller auth by DB role**: Seller/admin checks rely on the `users.role` field synced from Clerk at login

## Product

- **Storefront**: Browse/search/filter products, view details, add to cart, checkout (3 payment methods: COD, credit card, Fawry)
- **Orders**: Place orders, track status by order number (public), view order history
- **Reviews**: Leave 1-5 star reviews with comments on purchased products
- **Seller dashboard**: Revenue chart, order stats, product CRUD, inventory management
- **Admin panel**: User management + role assignment, all-orders management, product moderation

## User preferences

- Egyptian marketplace vibe — terracotta (#C4511A) primary color, warm cream background
- No emojis in UI
- Egyptian cities in city dropdown (Cairo, Alexandria, Giza, etc.)
- Payment methods: Cash on Delivery, Credit Card, Fawry
- Delivery fee: EGP 30 flat

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- The codegen script patches `lib/api-zod/src/index.ts` — do not revert that patch
- Orval zod config: `mode: "single"` (no `schemas` option)
- The `useLocation` hook (Wouter) must be called INSIDE `<WouterRouter>` — see App.tsx pattern
- API server must be restarted to pick up route changes (it builds from source on start)

## Pointers

- OpenAPI contract: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/index.ts`
- Generated hooks: `lib/api-client-react/src/generated/api.ts`
- Clerk auth skill: `.local/skills/clerk-auth/references/setup-and-customization.md`
