# Implementation Recommendations (Phase 0 / Audit-only)

## Guardrails
- No implementation performed. This document proposes next actions only.
- Workspace already contains uncommitted redesign changes; do not overwrite/discard them without explicit approval.
- `PHASE_0_AUDIT.md` was missing; recommendations follow the Phase 0 audit checklist provided in conversation and current source evidence.

## Priority 0 — Stabilize baseline (approval required before code changes)

1. **Restore a green baseline for auditability**
   - Evidence: `npm test -- --run` fails before tests execute with JSX parse error in `src/components/game/RustyAnvilShopScreen.tsx` (`className-ml-1 ...`, ~line 350).
   - Action: fix syntax error; reconcile `src/components/game/__tests__/RustyAnvilShopScreen.test.tsx` with actual component props/DOM.
   - Acceptance: `npm test -- --run` passes; `npx tsc --noEmit` passes.

2. **Resolve inventory equip/unequip contract break**
   - Evidence: `src/app/actions/inventory.ts` expects `{itemId,slot}` and uses removed `inventoryItem.item` relation; `src/components/game/InventoryScreen.tsx` calls `equipItemAction(characterId,itemId,slot)` / `unequipItemAction(characterId,itemId)`.
   - Action: choose one contract (recommended: server action signature matching UI or vice versa) and align to `InventoryItem -> ItemInstance -> ItemTemplate` schema.
   - Acceptance: equip/unequip compiles; manual/API-level smoke confirms DB slot swap/unequip works.

3. **Repair expedition reward/drop path to template-instance model**
   - Evidence: `src/lib/expeditions.ts` `grantDrop()` uses removed `itemId`/`inventorySlots`/`item` relation and missing helpers (`randomFloat`, `computeInstanceValue`, bad import path for item generator). It returns loot metadata but does not create `ItemInstance`/inventory rows in new model.
   - Action: rewrite drop resolution to select eligible published `ItemTemplate` (level +/- window as intended), roll via deterministic `rollInstanceFromTemplate`/`createRng`, create `ItemInstance` + `InventoryItem` transactionally when capacity allows, return DTO with instance/template display data; no instance persistence for unclaimed/non-granted drops.
   - Acceptance: expedition claim succeeds; inventory slot capacity enforced; no orphan instance created for skipped/unclaimed drops.

## Priority 1 — Complete item-system consolidation

4. **Consolidate to one item runtime path**
   - Evidence: new path (`catalog-admin.ts`, `item-instance.ts`, `item-lifecycle.ts`, `shop.ts`) coexists with legacy/WIP (`item-contracts.ts`, `item_generator.ts`, `services/item_service.ts`, `app/actions/shop.ts`, `scripts/migrate_items.ts` excluded).
   - Action: classify legacy files as delete/migrate/keep-shim; update imports to canonical modules; avoid `Math.random` and non-deterministic roll paths.
   - Acceptance: no runtime imports from legacy item service/generator; deterministic roll tests cover shop+expedition+starter flows.

5. **Implement/route missing sell-to-NPC flow (if required by product)**
   - Evidence: transactional `sellItem()` exists in `src/lib/item-lifecycle.ts`; no API/UI caller found.
   - Action: add server-authoritative endpoint/action and UI hook only after contract review; reuse `sellItem`.
   - Acceptance: selling removes item instance when fully sold, credits coins, respects ownership/quantity.

6. **Wire orphan-instance cleanup job**
   - Evidence: `cleanupOrphanInstances()` exists with TTL env default (`ITEM_INSTANCE_TTL_HOURS`); no scheduler/route/script wiring found.
   - Action: add explicit maintenance entrypoint (CLI/script/admin-only route) with safe logging; do not run automatically without approval.
   - Acceptance: dry-run/report mode available; deletes only unowned instances older than TTL.

## Priority 2 — Data/behavior correctness and safety

7. **Audit/confirm migration on real dev DB state**
   - Evidence: migration `20261221090000_item_template_instance_split` exists; session context indicates migrate status/deploy were run during redesign; local `dev.db`/shadow/test DB artifacts may exist.
   - Action: with approval, run read-only `prisma migrate status` against intended DB; backup before any deploy/reset.
   - Acceptance: migration status confirmed; no destructive reset.

8. **Add transaction/idempotency tests for critical mutations**
   - Evidence: complex logic in `expeditions.ts` and `item-lifecycle.ts` with money/loot/inventory side effects.
   - Action: add tests for restock idempotency, buy race/capacity/stack behavior, sell partial/full, expedition claim double-claim, drop capacity/no-orphan.
   - Acceptance: deterministic tests pass in CI/local.

9. **Harden auth/session for production posture (separately scoped)**
   - Evidence: `src/lib/session.ts` falls back to dev secret when `AUTH_SECRET` missing outside production; no rate limiting.
   - Action: require explicit secret in all deployed environments; add basic auth abuse controls.
   - Acceptance: startup fails fast without secret in deploy env; login/register throttled.

## Priority 3 — Cleanup / docs alignment

10. **Reconcile spec/docs with actual implementation**
    - Evidence: `docs/specs/GAME_LOGIC_SPECIFICATION.md` still describes old `Item` model and old expedition/inventory flows.
    - Action: update spec after code stabilization to reflect `ItemTemplate/ItemInstance`, lifecycle rules, slot-capacity semantics, and audit/log constraints.
    - Acceptance: spec matches schema and runtime contracts.

11. **Address known UI/encoding artifacts only during approved UI pass**
    - Evidence: some UI strings contain mojibake/replacement characters in source (e.g., create-character/map labels visible in files).
    - Action: fix in a dedicated UI pass with visual verification.
    - Acceptance: UI text renders correctly in supported locales.

## Suggested execution order (minimal-risk)
1. P0.1 syntax/test baseline
2. P0.2 inventory action contract
3. P0.3 expedition drop/claim integration
4. P1.4 legacy-path consolidation
5. P1.6 cleanup wiring
6. P2.8 tests
7. P2.7 migration status confirmation (read-only first)

## Decisions needed from owner
- Approve fixing the existing syntax/test blockers in working tree (currently blocks verification).
- Confirm canonical item runtime path (`item-instance.ts` + `item-lifecycle.ts`) and whether legacy `services/item_service.ts` / `item_generator.ts` should be removed or quarantined.
- Confirm expedition loot rule details when capacity is full (drop denied vs partial vs alternate behavior) and whether loot should use `LootSource` tables or current template-rarity roll.
- Confirm whether sell-to-NPC UI/API is in-scope now.
- Approve any DB-touching command beyond read-only status checks (none run by this audit).
