# Othmar – Current System Reference

This is an as-built reference for the current repository. It distinguishes working vertical slices
from design guidance and placeholders. For conventions when extending the game, see
[GAME-SYSTEM-GUIDE.md](./GAME-SYSTEM-GUIDE.md); for item authoring, see
[ITEM-BUILDER.md](./ITEM-BUILDER.md).

## 1. Runtime overview

The application is a Next.js App Router game using React, TypeScript, Prisma, and SQLite. Server
pages load authenticated game state. Server actions and API routes validate mutations and call
shared modules in `src/lib/`. Prisma models and migrations are the persistence source of truth;
client state is presentation state, not authority for character progression or expedition rewards.

| Area | Current status |
| --- | --- |
| Accounts and login | Registration, login, signed sessions, role checks |
| Character | One character per account, two races, appearance choices, stat allocation |
| Progression | XP and levels through 100; three stat points per level |
| Inventory | Item definitions, item instances, equipment, derived stats, loot capacity checks |
| World | Nine map destinations, Vesperfall district layer, active-expedition travel lock |
| Expeditions | Location-scoped offers, scheduling, timed queue, server resolution, replay, rewards |
| Chronicle | Five seeded chapter records; default chapter unlocks at character creation |
| Item/enemy admin | Admin-only item and enemy builders with server-side validation |
| Shop | Rusty Anvil weapon purchases, rotating stock, timed restock, paid manual restock |
| Arena, dungeons, general quests, NPC dialogue, other vendors, crafting | Not implemented as playable systems |

## 2. Accounts, login, and authorization

- `User` stores a unique username, bcrypt password hash, role, and creation time.
- Registration validates the username and password, hashes passwords with bcrypt (cost 12), then
  creates the account and starts character creation.
- Login compares the submitted password with the stored hash. Responses use the same invalid-login
  message for an unknown account and an incorrect password.
- Sessions use the `rpg_session` HTTP-only cookie. Its payload is HMAC-SHA256 signed and expires
  after seven days. The cookie uses `SameSite=Lax`, path `/`, and `Secure` in production.
- `AUTH_SECRET` must be explicitly configured in production. The development fallback is only for
  local use. Set a long, random value in the deployment environment; do not commit it.
- The optional post-login `next` value is restricted to same-origin paths.
- Roles are stored as strings. `player`, `moderator`, and `admin` are the known role values, but
  admin pages and mutation APIs currently authorize `admin`; there is no separate moderator
  permission system.
- Authorization is checked on the server. Hiding an admin control in the UI is not a security
  boundary. `requireUser`, `requireCharacter`, and `requireAdmin` are the shared page guards.
- The seed script is for local development. Do not copy seed-account credentials into deployment
  documentation or use seeded credentials outside a disposable local database.

## 3. Characters and progression

### Identity and creation

An account can own at most one `Character`; character names are unique. Character creation is
server-validated and records one of:

- **Valkor** — discipline, runes, and sealed relics.
- **Morvath** — truth, adaptation, and relics in use.

The character stores the chosen race and appearance options (head shape, eyes, hair, facial hair,
skin tone, rune pattern and color, bone growths, and scars). Appearance options are validated
against the selected race palette. Race currently affects identity, appearance, and presentation,
not the derived combat-stat formulas.

New characters use schema defaults: level 1, zero XP and unspent stat points, five base attributes
of 10, 100 gold, 100 Ash Seals, and Vesperfall as the current location. Default-unlocked Chronicle
chapters are linked during character creation.

### Attributes and derived values

Players assign unspent points to Strength, Agility, Intelligence, Endurance, or Luck. Allocation
is a server-side mutation scoped to the authenticated character.

Current derived-stat formulas in `src/lib/items.ts`:

- Attack = Strength × 2 + level + equipment attack bonuses.
- Defense = floor(Endurance × 1.2 + Agility × 0.3) + equipment defense bonuses.
- Maximum HP = 80 + Endurance × 12 + level × 8 + equipment HP bonuses.
- Maximum mana = 30 + Intelligence × 10 + level × 4 + equipment mana bonuses.
- Critical chance = 5 + Luck × 0.5 + Agility × 0.1 + equipment bonuses, capped at 100%.
- Evasion = Agility × 0.1 + equipment bonuses, capped at 75%.

The inventory screen also displays a speed estimate from Agility and Luck. It is not currently part
of the expedition combat calculation.

### XP curve

The maximum level is 100. XP required to advance from level `L` is:

`round(50 + 10 × (L − 1) + 0.05 × (L − 1)²)`

XP overflow carries through multiple levels. Each level gained awards three stat points, including
when a single reward crosses multiple levels. At level 100, further XP does not accumulate. The
curve requires approximately 69,400 total XP from level 1 to 100.

## 4. Items, equipment, and inventory

### Definitions and instances

`Item` is the canonical definition. Weapon, armor, off-hand, special properties, translations,
modifiers, vendor associations, and loot sources are stored in related tables. `InventoryItem` is
an owned instance; each physical copy currently has its own row. There is no stack-merging
inventory flow, even though `maxStackSize` is stored in item definitions.

Supported categories are helmet, chest, legs, boots, gloves, weapon, off-hand, and special item.
The item builder validates category/type/subcategory combinations. Required level is checked when
equipping an item and when expedition loot is selected.

Capacity is measured in item slot units (`inventorySlots`), not weight. Expedition loot grants
check the 24-unit capacity, excluding equipped items. The inventory counter uses slot units, but
the UI still renders one cell per item instance and does not visually span a multi-slot item across
multiple cells.

### Equipment and stats

Equipment has helmet, chest, legs, boots, weapon, shield/off-hand, gloves, and four special slots.
Equipment slots are unique per character and each item instance can occupy at most one equipment
slot. Equipping validates ownership, slot compatibility, and required level on the server.

Weapon damage contributes `round((damageMin + damageMax) / 4)` attack; armor contributes its armor
value to defense; off-hand armor and one quarter of block value contribute to defense. Weapon crit
and armor evasion values also feed their corresponding derived stats.

Equipped flat modifiers contribute to derived stats. The `expedition` scope currently affects
expedition gold only for `gold_gain_pct`. `on_hit` and `passive_perk` modifiers can be authored and
shown in item data, but do not yet drive combat abilities or status effects.

### Economy metadata and limitations

Item definitions store prices as integer values with a default currency code of `COP`. The Rusty
Anvil treats these values as whole Coins. Its shop uses a positive vendor price override first,
then the item's buy price; if both are missing or zero, it assigns a price from rarity and required
level (rarity bases: 60/80/180/360/720/1440 Coins from basic through legendary, plus 75 Coins per
required level above 1). Other vendors have no purchase/sell flow yet.

Durability is currently a definition field displayed in the tooltip; per-instance durability loss
and repair are not implemented. Tooltip durability therefore shows the definition value as both
current and maximum. `maxStackSize` is likewise stored but not applied to inventory stacking.

The admin item builder is restricted to admins. Item saves are validated server-side and audited.
Artwork uploads are admin-only, accept PNG/WebP, and enforce file-size and dimension limits.

## 5. Enemies and combat

`EnemyCreature` stores a stable slug, display copy, location, beast/humanoid kind, level range, HP,
damage range, armor, critical and evade chances, image paths, and active state. The admin enemy
builder validates numeric ranges, supported locations, and the currently supported local enemy and
weapon artwork.

The playable combat slice is the server-resolved combat simulation for expeditions:

1. Offers store a snapshot of eligible enemy data so a later admin edit does not silently rewrite
   an already-issued offer.
2. Before completion, the offer UI shows enemy stat ranges, not the exact enemy identity or rolled
   final stats.
3. The server resolves combat and rewards, persists structured hit/evade events and a combat log,
   and returns those events for replay.
4. The client animates the persisted result; it does not reroll hits or rewards.

This is not a general real-time combat system. Abilities, status effects, player-vs-player combat,
enemy intent, and a reusable encounter engine are not implemented.

## 6. World, quests, and expeditions

### World and locations

The world map currently lists nine destinations in `src/lib/world-locations.ts`: Vesperfall,
Mirewatch, Nullgard, Pit of Oaths, Sunken Vaults, Othmar's Spire, Cinderwall, Duskrend, and
Voidreach. Their tiers are 1–9. Map coordinates, descriptions, artwork, and displayed requirement
copy are maintained by the world-map UI.

The map's displayed level/PvP requirements are descriptive at present; a general location-unlock
system is not implemented. The current map records are marked unlocked. The active-expedition
travel lock is enforced separately.

Vesperfall has a third-layer district view with local markers for the Watchpost quest hub, smithy,
apothecary, relic broker, and quartermaster/storage. Shop and storage panels are stubs. The
Watchpost is the current place to browse expedition offers.

### Quest scope

There is no general `Quest`/objective/progress model yet. The current quest-like loop is the
location-scoped expedition offer system, backed by `LocationQuestConfig`, `ExpeditionOffer`,
`ExpeditionQueueEntry`, and `ActiveExpedition`.

Only Vesperfall is currently configured as a quest hub, with a level bracket of 1–10. The four
offers are Easy, Normal, Hard, and Dangerous. The effective offer level is the player's level
clamped to the location bracket.

The Rusty Anvil is the first playable vendor, available from the Smithy district and the Shop
navigation entry. Its rotating catalog contains published weapons only; eight slots are filled by
cycling through the current catalog, so duplicates are expected when the catalog is small. A stock
entry's quantity and sale price are persisted per vendor slot. Stock automatically rotates every
four hours when due. Players can rotate it early for one Ash Seal; automatic resets are free.
Buying one weapon validates the character's location, active-expedition state, required level,
Coins, stock quantity, and remaining 24-unit inventory capacity in one server transaction.

### Scheduling and resolution

- Offers are browsed at the Watchpost, not in the Expeditions navigation tab.
- Up to three offers may be staged before departure. Starting the journey activates the first
  queued run; at most one run is active for a character.
- Server-side checks and a unique nullable `openCharacterId` enforce the active-run lock. While a
  run is active, scheduling, district/shop access, and travel are blocked or redirected.
- Planned and active runs use absolute server timestamps. The queue advances automatically after
  resolution, including when a player returns after an expedition has ended.
- Expeditions displays only the active and scheduled runs. With no run, it shows an empty state and
  directions to the Watchpost without a navigation link.
- Normal completion awards rewards during server resolution. The result modal's **Claim Rewards**
  action acknowledges/clears the already-credited result; it does not award the rewards a second
  time. Battle replay uses the stored combat events.
- Early finish costs one Ash Seal per started five minutes remaining. The cost and resolution are
  applied atomically.
- Loot is selected from published items attached to matching `LootSource` records, subject to
  required level and remaining slot capacity.

## 7. Chronicle, NPCs, and shops

The seed data contains five Chronicle chapters. The first is unlocked by default; the other four
are sealed until another implemented flow unlocks them. The Chronicle UI reads `StoryChapter` and
character-specific `CharacterLore` records.

There is no NPC identity/dialogue model, general quest progression, selling flow, or crafting
system yet. `Vendor` and `VendorItem` hold catalog configuration; `VendorStock` and
`Vendor.nextRestockAt` persist the Rusty Anvil's current rotating stock. The other Vesperfall shop
districts remain placeholders. Arena and Dungeons routes are placeholder panels.

## 8. Database structure

The Prisma datasource is SQLite. `DATABASE_URL` selects the database; `.env.example` contains a
local development example. `prisma/schema.prisma` is the authoritative schema.

| Model | Purpose |
| --- | --- |
| `User` | Account name, password hash, role, and account timestamps |
| `Character` | One-to-one player character, appearance, attributes, currencies, location, and progression |
| `LocationQuestConfig` | Location level bracket and quest-hub flags |
| `EnemyCreature` | Admin-managed enemy definitions |
| `StoryChapter`, `CharacterLore` | Chronicle content and per-character unlocks |
| `Item` | Canonical item definitions and lifecycle status |
| `ItemTranslation` | Per-locale item names and flavor text |
| `WeaponStats`, `ArmorStats`, `OffHandStats`, `SpecialItemProperties` | Category-specific item data |
| `ItemModifier` | Scoped item stat/perk definitions |
| `Vendor`, `VendorItem` | Vendor metadata, catalog associations, and stock configuration |
| `VendorStock` | Current stock quantity and whole-Coin price per vendor slot |
| `LootSource` | Item drop source, chance, quantity range, location, and conditions JSON |
| `InventoryItem`, `EquipmentSlot` | Owned item instances and equipped slots |
| `ExpeditionOffer` | Per-character, location- and level-scoped offer snapshots |
| `ExpeditionQueueEntry` | Staged expedition order and scheduled timestamps |
| `ActiveExpedition` | Active/completed/claimed run, replay result, and active-run lock |
| `AuditLog` | Before/after snapshots for audited admin item and enemy changes |

The Rusty Anvil migration is additive: it adds `Vendor.nextRestockAt` and the `VendorStock` table.
Apply it to a local development database with `npm run db:push` after pulling the schema change.

Important database constraints include unique usernames and character names; one character per
user; one lore unlock per character/chapter; unique item and enemy slugs; one translation per
item/locale; one equipment item per character slot; one equipment slot per item instance; unique
queue positions per character; and a unique open-expedition lock per character.

SQLite foreign keys and application-level ownership checks are used; SQLite row-level security is
not used. Keep character ownership checks in each server mutation.

## 9. Useful source locations and verification

- Authentication/session: `src/app/actions/auth.ts`, `src/lib/auth.ts`,
  `src/lib/auth-redirect.ts`, `src/lib/session.ts`.
- Character and progression: `src/app/actions/character.ts`, `src/lib/progression.ts`,
  `src/lib/items.ts`.
- Item definitions and inventory: `src/lib/admin-items.ts`, `src/lib/item-bonuses.ts`,
  `src/lib/inventory.ts`, `src/app/actions/inventory.ts`.
- Enemies and expeditions: `src/lib/enemy-contracts.ts`, `src/lib/enemies.ts`,
  `src/lib/expedition-contracts.ts`, `src/lib/expeditions.ts`.
- World and Vesperfall districts: `src/lib/world-locations.ts`,
  `src/lib/vesperfall-districts.ts`.
- Database and seed data: `prisma/schema.prisma`, `prisma/seed.ts`.

Run TypeScript validation with `npx tsc --noEmit`, focused unit tests with `npx tsx --test` and
the relevant test files, and a production build with `npm run build`. Database setup uses
`npm run db:push` and local seed data uses `npm run db:seed`; review seed behavior before using it
against any shared database.
