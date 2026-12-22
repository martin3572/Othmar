# System Dependencies

## Scope / evidence
- Source of truth inspected: `package.json`, `prisma/schema.prisma`, migrations, `src/lib/*`, `src/app/*`, `src/components/*`.
- Audit-only document; no code changes.

## Runtime/platform dependencies
- **Node.js + npm scripts** (`package.json`): `dev/build/start` via Next.js; `test` via Vitest; `db:push/db:seed` via Prisma; `sim:balance` via `tsx`.
- **Next.js 16.5.3 App Router** (`src/app/**`): server components/pages, route handlers (`route.ts`), server actions (`"use server"`).
- **React 19.3.1 / React DOM 19.3.1**: UI rendering for pages/components.
- **TypeScript 5.x** (`tsconfig.json`, `next-env.d.ts`): strict typecheck (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`).
- **Tailwind CSS v4 + PostCSS** (`package.json`, `postcss.config.mjs`, `src/app/globals.css`).

## Data/storage dependencies
- **SQLite** via Prisma datasource (`prisma/schema.prisma`, `.env.example` `DATABASE_URL="file:./dev.db"`).
- **Prisma Client 6.12.0** (`src/lib/prisma.ts`) singleton; Prisma CLI 6.12.0 for generate/migrate/seed.
- **Migrations** (`prisma/migrations/*`, 10 total) including baseline and `20261221090000_item_template_instance_split`.
- **Static assets** under `public/assets/*` and `public/uploads/items/*` (admin upload target).

## Domain dependency graph (high level)

### Auth/session foundation
- `src/lib/session.ts` (HMAC cookie token) <- `src/lib/auth.ts` (cookies + Prisma user lookup) <- server actions/pages/API routes.
- `src/lib/auth-redirect.ts` used by login/register actions.
- `src/lib/validators.ts` used by auth/character actions.

### Character/profile/progression
- `prisma` models: `User`, `Character`, `CharacterLore`, `StoryChapter`.
- `src/lib/races.ts` + `src/lib/appearance.ts` <- `src/app/actions/character.ts` / create-character UI.
- `src/lib/game/attributes.ts` + `src/lib/game/progression.ts` <- `src/app/api/character/stats/route.ts` and `src/lib/inventory.ts`.
- `src/lib/character-overview.ts` <- game overview/chronicle pages.

### Item/catalog/instance system (new path)
- Schema: `ItemTemplate` + stat/modifier/translation/vendor/loot relations + `ItemInstance` + `InventoryItem` + `VendorStock`.
- Contracts/validation: `src/lib/item-schema.ts`, `src/lib/catalog-contracts.ts`, `src/lib/catalog-admin.ts`.
- Roll/name logic: `src/lib/item-instance.ts` (depends on `game/rng`, catalog contracts).
- Inventory/equipment read+derive: `src/lib/item-bonuses.ts`, `src/lib/items.ts`, `src/lib/inventory.ts`.
- Admin template API/UI: `src/app/api/admin/items/route.ts`, `src/app/admin/items/page.tsx`, `src/components/admin/ItemBuilder.tsx`, `src/lib/item-preview.ts`.
- Shop runtime: `src/lib/shop.ts` <- `src/lib/item-lifecycle.ts` + shop contracts + catalog bonuses; exposed by `src/app/api/shop/*` and Vesperfall smithy page/component.

### Expedition system
- Schema: `ExpeditionOffer`, `ExpeditionQueueEntry`, `ActiveExpedition`, `LocationQuestConfig`, `EnemyCreature`, `XpGrant`, `CombatLog`, `CharacterLore/StoryChapter` relations.
- Contracts/config: `src/lib/expedition-contracts.ts`, `src/lib/world-locations.ts`, `src/lib/enemy-contracts.ts`, `src/lib/game/*`.
- Service: `src/lib/expeditions.ts` orchestrates offer generation, queue/active transitions, combat resolution, XP grant, gold/item rewards, claim/finalize.
- API routes: `src/app/api/expeditions/*` (auth wrapper in `route-auth.ts`).
- UI: `src/app/game/expeditions/page.tsx`, Vesperfall quest hub page, `src/components/game/ExpeditionsScreen.tsx`, `ExpeditionResultModal.tsx`.

### World/map/location
- `src/lib/world-locations.ts`, `src/lib/vesperfall-districts.ts` define location IDs/tiers/district behavior.
- `src/app/actions/world.ts` performs travel mutation (blocked by active expedition).
- `src/components/game/WorldMap.tsx` + game location pages render/travel.

## External integrations / environment
- **No third-party network APIs** observed in runtime code paths audited (local DB + local assets).
- **Env vars:** `DATABASE_URL` (required by Prisma), `AUTH_SECRET` (required in production for session signing; dev fallback exists).
- **File system integration:** admin item image upload writes to `public/uploads/items` (`src/app/api/admin/items/upload/route.ts`).

## Build/test/tooling dependencies
- `vitest` + `@testing-library/*` + `jsdom` for tests (`vitest.config.mts`).
- `tsx` for Prisma seed/scripts and balance simulation.
- `prisma generate` runs on `postinstall`.

## Critical coupling / dependency risks
- **Schema-code coupling is tight**: many modules assume exact Prisma relation names (`inventoryItem.instance.template`, `vendorStock.instance.template`, etc.). Legacy code still assumes removed `Item` model/fields.
- **Dual contract sets**: `catalog-contracts.ts` (new) coexists with `item-contracts.ts` (legacy shape including `inventorySlots/currencyCode`), increasing misuse risk.
- **Expedition reward path depends on missing/legacy helpers** (`item_generator.ts` path/name mismatch, undefined `computeInstanceValue`/`randomFloat`) and removed schema fields.
- **UI/server action contract drift**: `InventoryScreen` call signature does not match `inventory.ts` server action.
- **Seed/scripts drift risk**: some scripts updated for templates (`scripts/seed_weapons.ts`) but other legacy/WIP scripts/services remain (`scripts/migrate_items.ts`, `src/lib/services/item_service.ts`, `src/app/actions/shop.ts`).
- **Process/tooling lock risk observed historically in session context**: Prisma engine rename EPERM when dev server locks DLL (not re-tested in this audit).

## Dependency-sensitive areas for next implementation phase
- Item instance lifecycle (create/transfer/delete/cleanup) across shop, expeditions, inventory, admin.
- Expedition claim transaction (idempotency + reward side effects + inventory capacity).
- Auth/session secret management for non-dev environments.
- Migration/backfill compatibility for existing SQLite DBs.
