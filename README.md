# FuturisticIOx Monorepo

Electronics, IoT, robotics, and industrial automation storefront (`apps/web`), separate-domain operations admin console (`apps/admin`), and shared Convex backend (`packages/convex`).

## Structure

- `apps/web` — Storefront (`Next.js 16.5.0`, App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`, Tailwind CSS v4) on port `3000`.
- `apps/admin` — Operations Admin Panel (`Next.js 16.5.0`, Tailwind CSS v4, Convex Auth v2 SSR) on port `3001`, deployed on a separate domain (e.g. `admin.futuristiciox.com`).
- `packages/convex` — Shared Convex schema, queries, admin mutations, actions, and `@convex-dev/auth` v2 components (`@futuristiciox/convex`).
- `packages/shared` — Shared TypeScript types, INR/TSV/WhatsApp formatters, and catalog constants (`@futuristiciox/shared`).
- `packages/typescript-config` — Shared `tsconfig` presets (`@futuristiciox/typescript-config`).
- `scripts/` — `create-admin.mjs`, `seed-convex.mjs`, `sync-catalog.mjs`.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Sync Convex schema, Auth components, and functions:
   ```bash
   npm run dev:convex
   ```
3. Provision the initial owner account (first-time setup):
   ```bash
   npm run admin:create -- --username owner --password "your-strong-password" --name "Govind Singh Rathore"
   ```
4. Configure matching `.env.local` values in `apps/web/.env.local` and `apps/admin/.env.local` (see `.env.example` in each app) for cross-domain cache revalidation (`REVALIDATE_SECRET`, `STOREFRONT_REVALIDATE_URL`, `NEXT_PUBLIC_STOREFRONT_URL`).
5. Start both apps in parallel via Turborepo:
   ```bash
   npm run dev
   ```
   - Storefront: `http://localhost:3000`
   - Admin Panel: `http://localhost:3001`

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```

## Separate-Domain Deployment

- Deploy `apps/web` (root directory `apps/web`) to your storefront domain (e.g. `https://futuristiciox.com`) with `NEXT_PUBLIC_CONVEX_URL` and `REVALIDATE_SECRET`.
- Deploy `apps/admin` (root directory `apps/admin`) to your admin domain (e.g. `https://admin.futuristiciox.com`) with `NEXT_PUBLIC_CONVEX_URL`, `STOREFRONT_REVALIDATE_URL=https://futuristiciox.com/api/revalidate`, `NEXT_PUBLIC_STOREFRONT_URL=https://futuristiciox.com`, and the same `REVALIDATE_SECRET`.
