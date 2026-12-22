# Project Audit

## Scope / audit method
- Audit-only pass based on source files in workspace (`src/`, `prisma/`, `package.json`, scripts, tests, docs). No app source/schema/migration/UI files were modified.
- Evidence sources: `prisma/schema.prisma`, migrations, `src/lib/*`, `src/app/*`, `src/components/*`, tests, and a read-only `npm test -- --run` execution during this audit (passed: 11 files / 51 tests).
- Context: workspace contains uncommitted redesign work (item template/instance split) plus other uncommitted changes. `PHASE_0_AUDIT.md` was not present; this audit follows the Phase 0 checklist provided in conversation.

## Executive summary
- The codebase is a Next.js 16 + React 19 + Prisma 6/SQLite RPG prototype with server-authoritative route handlers/server actions for most mutations.
- Core domains present: auth/session, character creation/appearance, progression/stats, inventory/equipment, Rusty Anvil shop, expeditions (offers/queue/active/claim), admin item templates, admin enemies, lore/chronicle/map/location UI.
- The item system has been partially redesigned to `ItemTemplate`/`ItemInstance` (schema, migration, new lifecycle/roll services, shop/inventory read path), but runtime integration is incomplete and inconsistent. Several legacy/WIP paths still target removed schema fields/contracts.
- Current working tree is not in a healthy runnable/testable state: `npm test -- --run` fails to transform `src/components/game/RustyAnvilShopScreen.tsx` (`className-ml-1` parse error at ~line 350).

## System inventory

### App/runtime
- Next.js App Router pages under `src/app` (`/`, auth, create-character, game overview/map/location/expeditions/shop/inventory/chronicle/arena/dungeons, admin items/enemies).
- API routes: character stats allocate/respec; admin items/enemies CRUD-ish endpoints + admin image upload; shop get/buy/refresh; expeditions start/schedule/active/offers/finish/claim.
- Server actions: auth, character creation, world travel, inventory equip/unequip, shop placeholder/legacy file (not the active shop UI path).

### Data/persistence
- Prisma schema/migrations present (10 migrations including `20261221090000_item_template_instance_split`).
- SQLite datasource (`DATABASE_URL`, `.env.example` uses `file:./dev.db`).
- Runtime Prisma client singleton in `src/lib/prisma.ts`.

### Game logic modules
- Pure-ish game formulas: `src/lib/game/*` (balance, rng, attributes, progression, derived stats, combat, xp, simulation).
- Domain services: `src/lib/expeditions.ts`, `src/lib/shop.ts`, `src/lib/inventory.ts`, `src/lib/item-instance.ts`, `src/lib/item-lifecycle.ts`, `src/lib/catalog-admin.ts`, `src/lib/enemies.ts`.
- Contracts/schemas: `src/lib/item-schema.ts`, `src/lib/catalog-contracts.ts`, `src/lib/expedition-contracts.ts`, `src/lib/enemy-contracts.ts`, `src/lib/shop-contracts.ts`, appearance/race/world contracts.

### Tests
- Vitest config (`vitest.config.mts`, jsdom). Tests present for game formulas, expedition contracts/logic, adapters, item-instance roll/name formatting, and a UI smoke test for Rusty Anvil shop.

## Feature-by-feature status

| Feature | Status | Evidence | Notes |
|---|---|---|---|
| Auth (register/login/session/logout) | Implemented (basic) | `src/app/actions/auth.ts`, `src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/validators.ts`, login/register pages | Cookie session is HMAC-signed (`AUTH_SECRET` fallback in non-prod). No rate limiting/email verification/password reset. |
| Character creation + appearance | Implemented | `src/app/actions/character.ts`, `src/lib/appearance.ts`, `src/lib/races.ts`, create-character page/form | Race/appearance validated server-side; starter state created in DB transaction. |
| Character overview/progression stats | Partial | `src/app/game/page.tsx`, `src/lib/character-overview.ts`, `src/lib/progression.ts`, `src/lib/game/progression.ts` | Overview shows stats/derived values and progression. Stat allocation API exists; UI component exists (`CharacterStatAllocation`). |
| Stat allocation/respec API | Implemented | `src/app/api/character/stats/route.ts`, `src/lib/game/attributes.ts` | Validates bounds/unspent points; writes audit log snapshots. Uses direct Prisma updates. |
| Inventory read/model | Partial | `src/lib/inventory.ts`, `src/lib/items.ts`, `src/lib/item-bonuses.ts`, `src/app/game/inventory/page.tsx` | Uses new `ItemInstance`+`ItemTemplate` read model and slot-capacity count. Starter item auto-granted when empty (side effect on read). |
| Equip/unequip inventory UI flow | Broken / conflicting | `src/app/actions/inventory.ts`, `src/components/game/InventoryScreen.tsx` | Server action expects `{itemId,slot}` and legacy `inventoryItem.item` relation; UI calls `equipItemAction(characterId,itemId,slot)` / `unequipItemAction(characterId,itemId)` and expects `{ok,error}`. Schema no longer has `InventoryItem.item`. |
| Shop (Rusty Anvil) catalog/stock/buy API | Implemented (new model) | `src/lib/shop.ts`, `src/lib/item-lifecycle.ts`, `src/app/api/shop/*`, `src/app/game/vesperfall/[district]/page.tsx` | Uses `ItemTemplate` catalog + `VendorStock` instance rows, level window +/-2, deterministic stock plan, transactional restock/buy. Manual restock endpoint exists. |
| Shop UI | Partial / currently broken syntax | `src/components/game/RustyAnvilShopScreen.tsx`, test `src/components/game/__tests__/RustyAnvilShopScreen.test.tsx` | Component contains parse error (`className-ml-1 ...`) causing Vitest transform failure. Test also appears stale vs current component/data shape. |
| Selling items | Partial (service only) | `src/lib/item-lifecycle.ts` (`sellItem`) | Transactional sell/delete-instance logic exists, but no API route/action/UI found invoking it. |
| Expedition offers/queue/active/claim lifecycle | Partial | `src/lib/expeditions.ts`, `src/app/api/expeditions/*`, `src/components/game/ExpeditionsScreen.tsx` | Strong lifecycle/state handling and idempotent XP grant/claim patterns exist, but reward drop implementation is legacy/broken against new schema (see findings). |
| Expedition reward drops (items) | Broken | `src/lib/expeditions.ts` (`grantDrop`) | Uses removed fields (`InventoryItem.itemId`, `inventorySlots`, `item` include) and undefined helpers (`randomFloat`, `computeInstanceValue`) / missing import for `computeInstanceValue`; rolls stats from non-existent `selectedTemplate.statRanges`; does not create `ItemInstance` records. |
| Combat/progression formulas | Implemented (module-level) | `src/lib/game/*`, tests under `src/lib/game/__tests__` and `src/lib/__tests__` | Deterministic RNG-based combat/xp/progression utilities and tests exist. |
| Admin item templates | Partial | `src/app/api/admin/items/route.ts`, `src/lib/catalog-admin.ts`, `src/components/admin/ItemBuilder.tsx` | Template CRUD/validation/audit snapshots present. No delete endpoint. Upload route exists for item art. Admin UI is "quick create/edit" oriented. |
| Admin enemies | Implemented (basic) | `src/app/api/admin/enemies/route.ts`, `src/lib/enemies.ts`, `src/lib/enemy-contracts.ts`, admin page/builder | List/create/update with validation and audit log. |
| World map/travel/location gating | Implemented (basic) | `src/lib/world-locations.ts`, `src/lib/vesperfall-districts.ts`, `src/app/actions/world.ts`, map/location pages | Travel blocked while active expedition; Vesperfall district routing includes smithy/shop and quest hub. |
| Lore/chronicle | Partial | `src/lib/character-overview.ts`, `src/lib/lore.ts`, chronicle page | Read/display of chapters/unlocks exists; no clear unlock mutation path audited in runtime actions/routes. |
| Audit logging | Partial | `src/lib/catalog-admin.ts`, `src/lib/item-lifecycle.ts`, `src/lib/enemies.ts`, `src/app/api/character/stats/route.ts`, schema `AuditLog` | Present for some mutations; not universal. Stores JSON snapshots (no FK to item instances) which matches redesign constraint. |

## Key audit findings (evidence)
- **Schema redesign present:** `prisma/schema.prisma` defines `ItemTemplate`, `ItemInstance`, `InventoryItem.instanceId`, `VendorStock.instanceId`, and comments that audit logs store JSON snapshots only.
- **Migration present:** `prisma/migrations/20261221090000_item_template_instance_split/migration.sql` performs table rebuild/backfill and drops legacy item columns/relations.
- **New lifecycle services present:** `src/lib/item-instance.ts` (deterministic roll/name formatting) and `src/lib/item-lifecycle.ts` (restock/buy/sell/orphan cleanup, slot-capacity count, transactional behavior).
- **Legacy/broken expedition drop path:** `src/lib/expeditions.ts` imports `calculateItemWeight, rollSkewedStat` from `@/lib/item_generator` (path mismatch; actual file is `item_generator.ts`) and uses undefined `computeInstanceValue`/`randomFloat`; also queries/writes removed `inventoryItem.itemId` / `item` relation and `inventorySlots`.
- **Legacy/broken inventory mutation path:** `src/app/actions/inventory.ts` uses removed `item` relation and incompatible function signatures versus `InventoryScreen`.
- **Legacy/WIP files still in tree:** `src/lib/services/item_service.ts` (old Prisma field names like `defaultRarity` filters against old assumptions and `Math.random`), `src/lib/item_generator.ts`, `src/app/actions/shop.ts` (duplicate of shop lib), `scripts/migrate_items.ts` excluded by tsconfig.
- **Current test blocker:** `npm test -- --run` fails before test execution due JSX parse error in `src/components/game/RustyAnvilShopScreen.tsx` (reported by Vitest/Vite/OXC).

## Risks / blockers
- **High:** Expedition claiming/resolution can fail at runtime when drop logic executes (schema/code mismatch and undefined symbols).
- **High:** Inventory equip/unequip is likely non-functional due contract mismatch between UI and server action and removed Prisma relations.
- **High:** Working tree is not green; UI syntax error blocks test run.
- **Medium:** Dual/legacy item systems (`item-instance.ts` + `item-lifecycle.ts` + `catalog-admin.ts` vs `services/item_service.ts` + `item_generator.ts` + `item-contracts.ts`) create drift and accidental reuse risk.
- **Medium:** Read path has side effects (`getInventory` can create starter instance/item).
- **Medium:** No observed automated enforcement for "no FK from audit/combat logs to ItemInstance" beyond schema design (currently satisfied) and no cleanup job wiring for orphan instances.
- **Low/Process:** Audit requested against missing `PHASE_0_AUDIT.md`; this report is based on chat spec.

## Recommended next step (approval needed before implementation)
1. Stabilize working tree: fix the `RustyAnvilShopScreen.tsx` syntax error and reconcile stale shop UI test/data shape; rerun `npm test -- --run` and `npx tsc --noEmit`.
2. Reconcile item system to one runtime path: remove/retire legacy `item_service.ts`/`item_generator.ts` usage, align `expeditions.ts` drop flow to `ItemInstance` creation + inventory slot rules + deterministic RNG, and align inventory server action signatures/contracts with `InventoryScreen`.
3. Add focused integration tests for transactional flows (restock, buy, sell, expedition claim drop, orphan cleanup) before further feature work.

