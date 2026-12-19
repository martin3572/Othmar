# Othmar Game System Build Guide

This document is the implementation contract for extending Othmar. For a factual snapshot of what
is currently implemented, see [SYSTEM-REFERENCE.md](./SYSTEM-REFERENCE.md). The repository has
working account and character flows, inventory/equipment, Chronicle, admin item/enemy builders,
and a timed expedition vertical slice with server-resolved combat and replay. It does not yet have
general quests, NPC dialogue, the full vendor economy (Rusty Anvil purchases are the first shop
slice), crafting, arena combat, dungeons, or a reusable real-time combat system.

Use this guide before implementing a feature. Its future-system sections are design requirements,
not claims that those systems already exist.

## 1. Design and implementation rules

1. Use the server database as the source of truth. Do not calculate or persist progression on
   client state alone.
2. Add data models before adding polished UI.
3. Keep server DTOs, UI components, and validation rules separate.
4. Reuse existing Next.js App Router patterns: server pages load data, client components handle
   interaction, and server actions/API routes perform mutations.
5. Use one canonical definition for every item, enemy, location, quest, NPC, and drop source.
6. Never duplicate lore or game rules across unrelated files. Put shared constants in `src/lib/`.
7. Preserve existing type safety and add database constraints for state combinations that must
   never be invalid.
8. Every implemented system needs a focused test or deterministic verification. Add tests only
   for behavior that is introduced or fixed.
9. Do not add weight or encumbrance. Capacity is slot-based through `inventorySlots`.
10. Do not introduce classes, levels, or progression systems that contradict the existing
    Valkor/Morvath identity unless the guide is updated first.
11. Dark fantasy UI should feel archival, restrained, and dangerous. Avoid bright arcade styling,
    cheerful colors, explanatory tutorial panels, or generic MMO chrome.

## 2. Current foundations

Preserve these existing conventions:

- Framework: Next.js App Router, React, Tailwind CSS, Prisma, SQLite.
- Currency: minor units are stored in `*PriceMinor` fields. The existing currency code is `COP`.
- Character resources: `strength`, `agility`, `intelligence`, `endurance`, `luck`, `level`,
  `xp`, `gold`, and `ashSeals` (the Ash Seals currency).
- Main race identities: Valkor and Morvath.
- World premise: the Century of Silence erased memories older than one hundred years. Magic,
  runes, and relics have physical and psychological costs.
- Chronicle: five story chapters, with the first unlocked by default.
- Shared UI tokens: `Cinzel` display font, `Crimson Pro` body font, ink/slate/panel colors,
  bronze highlights, and minor Valkor blue/Morvath purple accents.
- Routes: `/game`, `/game/inventory`, `/game/expeditions`, `/game/arena`, `/game/shop`,
  `/game/dungeons`, `/game/chronicle`, and `/game/map`.

---

# UI instructions

## Visual language

- Base surfaces: dark ink, slate, and panel colors from `src/app/globals.css`.
- Metallic emphasis: bronze for primary actions and frame details.
- Race emphasis: Valkor uses blue; Morvath uses purple.
- Status emphasis: bronze for progress and success, rust for danger or failure.
- Borders should be thin and engraved rather than glossy.
- Prefer square or slightly rounded corners. No pill-heavy navigation.
- Use sparse separators and rune-style numbering.
- Headings use the display font; body copy and game results use the body font.

## Navigation

- Keep the top bar for identity, level, XP, gold, Ash Seals, map access, admin access, and logout.
- Keep the left/sidebar navigation for major game areas.
- On mobile, collapse the sidebar into a compact two-column or equivalent touch-friendly layout.
- Preserve route and sidebar context during loading and errors.
- Place destructive confirmations directly near the affected item or action.
- Do not show placeholder panels for implemented features. Replace each placeholder with a real
  loading, empty, permission, or no-route state.

## Responsive behavior

- Build desktop-first, then preserve the following at smaller widths:
  - all actions remain reachable;
  - inventory and equipment use an accessible list or grid instead of desktop-only dragging;
  - map locations have readable touch targets;
  - tooltips become focusable detail panels or drawers;
  - tables become stacked cards or horizontally contained only when necessary.
- Keyboard navigation is mandatory. Every mouse drag action must have a keyboard or button
  equivalent.
- Modal dialogs must trap focus, support Escape, preserve scroll, and restore focus on close.

## Common states

Every data screen must handle:

1. loading;
2. empty;
3. insufficient requirements;
4. permission denied;
5. server or save failure;
6. success;
7. stale or recently changed data.

Mutations must use optimistic UI only when the server result can be verified and rolled back.
Never display a success state before the mutation succeeds.

## UI names

- “Character” is the character overview.
- “Inventory” is the player inventory and equipment screen.
- “Expeditions” is large-scale PvE travel and timed runs.
- “Arena” is PvP competition.
- “Reliquary” is a vendor/shop surface.
- “Dungeons” is instanced PvE content.
- “Chronicle” is story and chapter progression.

---

# World instructions

## Canonical world model

Create shared location records for the nine existing map destinations:

1. Vesperfall
2. Mirewatch
3. Nullgard
4. Pit of Oaths
5. Sunken Vaults
6. Othmar’s Spire
7. Cinderwall
8. Duskrend
9. Voidreach

Location data must include:

- stable slug and display name;
- region or biome;
- location category;
- description;
- map coordinates;
- background and art assets;
- level requirements;
- PvE/PvP flags;
- unlock rules;
- vendors, NPCs, quests, enemies, loot pools, and fast-travel data.

The world map is a view of canonical location records, not a separate hard-coded list.

## Location rules

- Vesperfall is the level 1 sanctuary and new-player starting hub.
- Mirewatch begins the frontier progression.
- Nullgard is the central contested hub.
- Pit of Oaths is a player-vs-player arena.
- Sunken Vaults is the first subterranean dungeon milestone.
- Othmar’s Spire is a major story milestone.
- Cinderwall and Duskrend are high-risk border/frontier zones.
- Voidreach is an endgame anomaly zone.

Unlocking must be rule-based. Never rely only on map presentation. For PvP kill requirements,
store the requirement and count verified PvP wins or kills server-side.

## World state

The database must distinguish:

- permanent world facts;
- character-specific unlocks;
- location status;
- event or restock state;
- quest state;
- threat/difficulty state.

World changes must be reproducible from server state. Do not use local-only timers or flags as
the authority.

## Lore boundaries

- The world remembers only the last one hundred years.
- Valkor seek to seal dangerous memories and relics.
- Morvath seek to recover stolen truth and power.
- Magic produces a cost. Its use may consume resources, durability, memory, health, or shared
  conditions.
- Ruins, borderlands, and anomalies can expose contradictory fragments of the past.
- NPC and quest dialogue must state only what that NPC knows. Conflicting testimony is a feature.

---

# Item instructions

The canonical item implementation is the Prisma `Item` model and its child tables. Use
`docs/ITEM-BUILDER.md` together with this guide.

## Core item rules

- An item definition is immutable as a published economy record except through audited changes.
- Item instances belong to characters through `InventoryItem`.
- Capacity is slot-based only. `inventorySlots` is the only capacity field.
- `Item.maxStackSize` applies to stackable inventory implementation, not as an unstructured
  capacity substitute.
- Draft, published, and archived are the valid lifecycle states.
- Slugs are stable, unique, and lowercase with hyphen separators.
- Required level is never bypassed by UI state; validate server-side.
- All prices are minor currency units.
- Durability is a bounded item property. Indestructible items use the existing duration/design
  convention and must not use negative durability.

## Categories

Valid categories:

- helmet
- chest
- legs
- boots
- gloves
- weapon
- off_hand
- special_item

Category combinations must remain enforced in code and database validation:

- armor: light/heavy, no subcategory;
- weapon: sword/axe/staff/dagger/bow plus one_hand/two_hand;
- off-hand: shield/relic and matching subcategory;
- special items: no weapon type or subcategory.

Do not add category combinations without updating `src/lib/item-schema.ts`, Prisma constraints,
the admin builder, item tooltips, and inventory slots.

## Equipment and inventory

Preserve these equipment slots:

- helmet
- chest
- legs
- boots
- gloves
- weapon
- shield
- special1/special2/special3

Keep equip, unequip, swap, and compatibility rules server-authoritative. A single transaction
must handle occupant replacement and rollback. An item cannot be equipped if:

- it belongs to another character;
- its required level is unmet;
- its category or subtype is incompatible;
- its instance is destroyed or otherwise unavailable;
- the character is in a state that disallows gear changes.

## Modifiers

Use `ItemModifier` rather than adding unlimited modifier columns to `Item`.

Valid value types:

- `flat`
- `percent_add`
- `percent_mult`

Valid scopes:

- `equipped`
- `on_hit`
- `expedition`
- `passive_perk`

Modifier keys must be registered stat keys. Do not invent arbitrary keys inside UI or seed files.
Before adding a key, update the central stat key registry and every combat calculation that reads
it.

## Loot and vendors

- Loot source type may be enemy, chest, node, quest, or event.
- Every drop must specify source ID, probability, quantity range, and optional conditions.
- Conditions must be serialized JSON objects and validated, not trusted executable code.
- Vendor stock is location and vendor-specific.
- Vendor price overrides are minor units.
- Restock rules must be stored as data. Implementers must provide deterministic restock behavior.
- Loot and restock calculations run server-side and are auditable.

## Item UI

- Preserve the rarity-framed item tooltip.
- Show rarity, item type, required level, capacity, durability, primary stats, modifier lines,
  perks, and buy/sell values.
- Use rarity colors consistently across inventory, tooltips, loot, and the builder preview.
- Never alter tooltip data in a component separately from `previewTooltip`.
- Artwork uploads must validate size, MIME type, and safe path/key generation.
- Admin actions require the admin role and must produce audit records.

---

# Combat instructions

## Scope

Combat is currently not modeled. Implement a deterministic server simulation before adding
animation, PvP matchmaking, or real-time UI.

## Primary derived stats

Current derived-stat formulas are the initial baseline:

- attack: strength × 2 + level + attack equipment modifiers;
- defense: floor(endurance × 1.2 + agility × 0.3) + defense equipment modifiers;
- max HP: 80 + endurance × 12 + level × 8 + HP modifiers;
- max mana: 30 + intelligence × 10 + level × 4 + mana modifiers;
- critical chance: 5 + luck × 0.5 + agility × 0.1 + critical modifiers, capped at 100%.

Rebalance formulas in one shared server module. Do not copy formulas into UI components.

## Combat entities

Create canonical models for:

- characters;
- enemies;
- NPC combatants;
- abilities;
- status effects;
- encounter instances;
- combatants and their current stats;
- action logs;
- rewards.

Do not treat a character row, item row, or enemy seed as mutable encounter state.

## Encounter rules

- Every encounter is a server-created instance with a seed or replay identifier.
- Determine order, hit checks, damage, critical hits, effects, rewards, and outcomes on the
  server.
- Store the final outcome and a sanitized action log for replay or audit.
- A disconnected or stale client cannot alter combat state.
- Prevent duplicate actions, double rewards, and out-of-turn actions.
- Victory, defeat, flee, surrender, timeout, and interruption must have explicit terminal states.
- Combat rewards must pass through one atomic transaction: enemy reward, character XP/currency,
  loot, quest progress, and encounter completion.

## Damage model

Start with a simple but complete model:

- damage type: slash, pierce, blunt, or magic;
- weapon damage range;
- attack speed;
- armor and evasion;
- shield block chance and block value;
- ward;
- critical chance;
- resistance and weakness hooks.

Do not begin with percentage-only or random UI calculations. Randomness must be seeded or
recorded by the server for verifiability.

## PvE and PvP

PvE:

- enemy data is generated from canonical enemy definitions plus difficulty and zone modifiers;
- declare entry-resource rules explicitly; timed expeditions spend Ash Seals only when ended early;
- bosses need explicit phases and lockout rules;
- drops use canonical loot sources.

PvP:

- verify level and PvP-kill requirements server-side;
- separate level, arena rating, and total PvP kills;
- no PvP reward or kill count may be client-supplied;
- arena outcomes must prevent duplicate and retroactive counting.
- PvP zones must clearly separate safe hubs, contested areas, and kill arenas.

## Combat UI

- Show health, Ash Seal balance, mana/ward, active effects, action availability, enemy intent, and the
  latest combat action.
- Use readable text or iconography for damage, healing, blocked damage, misses, critical hits,
  and status changes.
- Keep combat results consistent with server logs.
- Add animations only after deterministic outcomes and accessibility fallbacks exist.

---

# Timed expedition instructions

The current Expeditions vertical slice provides four server-generated offers at configured quest
hubs: easy, normal, hard, and dangerous. Offer cards show estimated enemy ranges and a risk
comparison, but must not reveal the rolled enemy or final stats before a run resolves.

- Persist offers and expedition schedules in SQLite; never use client timers as the source of truth.
- Store absolute server start/end timestamps and derive visible countdowns from the server clock.
- Clamp player level to the quest hub's configured bracket before generating enemy, reward, and
  rarity scaling. Vesperfall is the initial level 1–10 hub; add future hubs through
  `location_quest_configs` data rather than hard-coded service logic.
- Allow up to three expeditions to be scheduled at the Vesperfall Watchpost before departure.
  Starting the journey activates the first; keep the active run protected by the unique nullable
  `openCharacterId` key, and reject further scheduling while a run is active.
- Offer selection belongs to the location's quest board. Vesperfall's district markers are on its
  location map and open the third-layer district views. The Expeditions page displays only active
  and scheduled runs with a server-synced active-run countdown; its empty state gives directions
  to the Watchpost without a navigation link. Vesperfall district definitions are configured in
  `src/lib/vesperfall-districts.ts`.
- Scope every offer, queue, active-run, and travel operation to the authenticated character.
- Resolve completed runs and credit rewards server-side in one transaction, then start the next
  scheduled run automatically. Lock travel and district access while a run is active. Offline time
  advances the saved schedule; the next authenticated request processes all runs whose end
  timestamps have passed.
- Persist enemy definitions with level/location bounds, HP, damage, armor, crit, evade, and local
  image paths and a beast/humanoid classification. Humanoids may define a local weapon image.
  Resolve a random eligible creature and level using server-side structured combat events.
- Replay the persisted combat events on the client; never reroll or infer combat outcomes for the
  animation. Use the character creation portrait and equipped weapon snapshot, with local fallbacks.
- Credit XP, gold modifiers, and slot-limited loot exactly once in the resolution transaction.
  Keep the result available until the player acknowledges the replay; acknowledging only clears the
  result screen and must never grant rewards again.
- Early finish costs one Ash Seal per started five minutes remaining, is charged atomically with
  resolution, and immediately advances the next queued run. A completed timer resolves without
  an Ash Seal charge.
- Use published items connected through existing `LootSource` rows. Check item level requirements
  and available inventory slots; do not introduce weight or encumbrance.
- Block map travel while any active or planned run remains and direct the player to the queue view.
- Keep the offer order fixed by difficulty. Show rarity tier names and weights without exposing
  specific enemy identity.
- Character progression is capped at level 100. XP required for the next level is
  `round(50 + 10 × (level − 1) + 0.05 × (level − 1)²)`; carry excess XP across level-ups and stop
  accumulating progression XP at the cap. This requires about 69,400 total XP from level 1 to 100.
- Award three unspent stat points for every level gained in the same transaction as expedition
  rewards. Players assign points to Strength, Agility, Intelligence, Endurance, or Luck in Sanctum;
  validate and spend each point server-side against the authenticated character.

The SQL migration describes SQLite ownership through foreign keys and application-level
character scoping; SQLite does not support row-level security policies.

---

# Quest instructions

## Quest model

Create canonical models for quests, stages, objectives, rewards, prerequisites, and character
quest progress.

Store:

- quest slug and title;
- giver/location;
- faction/race requirements;
- level requirements;
- prerequisite quests;
- chapter or story gate;
- repeatable policy;
- objectives and their target quantities;
- stage dialogue;
- rewards;
- expiration or reset policy;
- completion and failure rules.

## Quest lifecycle

Every quest instance has an explicit state:

- unavailable;
- available;
- active;
- objective complete;
- ready to turn in;
- completed;
- failed;
- abandoned;
- expired if time-bound.

Quest state transitions must be server-authoritative and validated. Do not infer completion by
the presence of an item or UI click.

## Objectives

Use objective data instead of hard-coded quest branches. Initial objective types may include:

- defeat enemy;
- collect item;
- visit location;
- talk to NPC;
- discover object or fragment;
- equip or use item;
- win PvP encounter;
- complete dungeon or expedition;
- make a story choice.

Objective progress must be event-driven and idempotent. A repeated event must not advance an
objective twice.

## Quest rewards

Quest rewards must be atomic with quest completion and include:

- XP;
- currency;
- items;
- lore unlock;
- reputation or faction state;
- world unlock;
- next quest unlock.

A player must never receive rewards twice for the same quest instance.

## Story integration

- The first five story chapters are already the central Chronicle spine.
- Quests can unlock chapters, but chapters must not be directly unlocked by client state.
- Side quests must add contradictory, local, or personal information without contradicting
  canonical world rules.
- Story choices must be recorded with quest/version context so text and state can remain stable
  historically.

---

# NPC instructions

## Canonical NPC model

Create data for NPC identity and behavior:

- stable slug;
- display name;
- location;
- role category;
- portrait/art asset;
- faction/race alignment;
- dialogue state;
- quest availability;
- vendor ID;
- schedules or availability rules;
- intro and idle text;
- secrets or lore known;
- disposition toward player state.

NPCs are not decorative page data. Separate identity, location, dialogue, service, and quest
relationships.

## NPC roles

Initial role categories:

- quest giver;
- vendor;
- smith/repairer;
- healer;
- chronicler;
- faction representative;
- guard;
- enemy captain;
- lore witness;
- travel or world-service NPC.

Every role must declare its allowed actions. Do not add new interactions directly to a visual
NPC card unless the action is modeled and authorized server-side.

## Dialogue

- Dialogue is stateful, not a static body of text.
- Select lines from unlock conditions and current quest state.
- Each line may reveal lore, set a quest state, open a shop, or provide a travel service.
- Dialogue choices must return server-verified results.
- Sensitive NPC knowledge must respect the known-memory and faction rules.
- NPCs may lie or remember incorrectly, but the implementation must tag the source of the claim.

## Vendors and services

- Vendors reference canonical `Vendor` records.
- Vendor inventory is generated from `VendorItem` stock records.
- Purchases verify character ownership, stock, currency, level, and quest/world restrictions.
- Selling verifies ownership and uses canonical sell-price or override rules.
- Restocks are server-calculated; stale UI stock must be refreshed after a transaction.
- Repair/durability operations must be separate, auditable mutations.

## NPC PvE behavior

Hostile NPC combatants use enemy/NPC combat definitions rather than quest dialogue records.
NPC identity may provide lore and visual data, but combat stats use encounter data.

---

# Data and module structure

Add new canonical modules only under clear responsibilities:

- `src/lib/world.ts`: location rules and world unlock validation.
- `src/lib/combat.ts`: derived stats and combat simulation entry points.
- `src/lib/quests.ts`: quest loading and objective evaluation.
- `src/lib/npcs.ts`: NPC loading and interaction DTOs.
- `src/lib/vendors.ts`: stock, purchase, sell, and restock rules.
- `src/lib/items.ts`: item and equipment DTO rules.
- `src/lib/lore.ts`: fixed world premise and global lore copy.

API routes and server actions must call shared functions. They must not own independent game
rules.

## Suggested Prisma additions

When implementation begins, add and migrate models for:

- `Location`
- `LocationUnlock`
- `CharacterLocationUnlock`
- `Enemy`
- `EnemyVariant`
- `Ability`
- `StatusEffect`
- `Encounter`
- `EncounterCombatant`
- `CombatAction`
- `Quest`
- `QuestStage`
- `QuestObjective`
- `QuestReward`
- `CharacterQuest`
- `ObjectiveProgress`
- `Npc`
- `NpcDialogue`
- `NpcLocation`
- `Faction` and reputation state if faction design is approved

Do not add these models or fields as a single unreviewed migration. Implement vertical slices:
one location, NPC, quest, enemy, or vendor flow at a time.

## Validation and security

- Revalidate character ownership in every inventory, quest, combat, and vendor mutation.
- Do not trust level, XP, gold, stock, loot, damage, victory, or quest completion from the client.
- Use database transactions for all reward/grant/multi-row state changes.
- Add Prisma indexes for character, location, source, status, and objective queries.
- Keep audit logs for admin item changes and use them for economy-affecting operations.
- Never expose password hashes, private seed data, internal combat seeds, or admin-only state.

---

# Implementation order

Build in this order:

1. stabilize item and inventory contracts;
2. canonicalize locations and server-side location unlocks;
3. complete the Rusty Anvil economy with selling and vendor-management flows;
4. add enemies and a deterministic PvE encounter;
5. add one dungeon/expedition vertical slice;
6. add NPC identity and a server-authorized dialogue service;
7. add one quest with objective progress and atomic rewards;
8. connect quest rewards to Chronicle fragments;
9. add arena and verified PvP outcomes;
10. expand content only after the underlying vertical slice is proven.

Do not build every placeholder route at once. Finish one complete loop before expanding content:

**discover location -> receive quest/dialogue -> enter encounter -> earn loot/rewards -> update
quest -> unlock lore/location -> return to the hub**

## Acceptance checklist

A feature is not complete until:

- [ ] canonical database records exist;
- [ ] server authorization and ownership checks exist;
- [ ] loading and error states exist;
- [ ] UI is keyboard and mobile usable;
- [ ] stale or duplicate mutations are safe;
- [ ] rewards and state changes are atomic;
- [ ] lore copy follows the Othmar memory rules;
- [ ] Item, world, and combat tooltips share canonical data;
- [ ] focused verification passes;
- [ ] placeholder copy is removed;
- [ ] no unrelated existing changes were modified.
