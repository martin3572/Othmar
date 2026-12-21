# Game Logic Specification - Othmar

This document provides a programmatic overview of the "Othmar" game systems to guide future development and modifications. It maps every core mechanic to its corresponding file path, data model, and logic flow.

## 1. Project Overview
- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **Database**: SQLite via Prisma ORM
- **Styling**: Tailwind CSS v4
- **Core Pattern**: Server Actions for state mutations; `src/lib` for pure logic and data transformations.

---

## 2. Data Models (Prisma Schema)
*Location: `prisma/schema.prisma`*

### User & Character
- **User**: Authentication, roles (`player`, `admin`), and links to a single `Character`.
- **Character**: The primary state object. Contains stats (strength, agility, etc.), progression (level, xp), currency (gold, ashSeals), appearance data, and relations to inventory/expeditions.

### Items & Equipment
- **Item**: Canonical definitions including rarity, category, durability, and prices.
- **WeaponStats / ArmorStats / OffHandStats**: One-to-one relations with `Item` for specific combat modifiers.
- **SpecialItemProperties**: For consumable or special effects (duration, scope).
- **InventoryItem**: The "instance" of an item owned by a character.
- **EquipmentSlot**: Maps an `InventoryItem` to a specific slot on a `Character`.

### Expeditions
- **ExpeditionOffer**: Available missions based on location, difficulty, and level requirements. Includes loot previews and enemy pool definitions (JSON).
- **ExpeditionQueueEntry**: A character's "pending" expeditions.
- **ActiveExpedition**: The current state of a running expedition (startedAt, endsAt, resultJson).

### World & Lore
- **LocationQuestConfig**: Level requirements and quest hub status for world locations.
- **StoryChapter**: Narrative milestones.
- **CharacterLore**: Tracks which chapters a specific character has unlocked.

---

## 3. Character System Logic

### Stat Derivation
*Logic Location: `src/lib/items.ts` -> `deriveStats()`*
The game does not store "Attack" or "Defense" directly on the character. They are derived dynamically every time the UI renders:
1.  **Base Stats**: Derived from Character attributes (e.g., `strength * 2`).
2.  **Equipment Bonuses**: Summed from all equipped items in `InventoryItem`.
3.  **Level Scaling**: Added directly to base stats.
4.  **Final Calculation**:
    *   `Attack`: (Strength * 2) + Level + Equipment Attack Bonus.
    *   `Defense`: floor((Endurance * 1.2) + (Agility * 0.3)) + Equipment Defense Bonus.
    *   `MaxHP`: 80 + (Endurance * 12) + (Level * 8) + Equipment HP Bonus.
    *   `MaxMana`: 30 + (Intelligence * 10) + (Level * 4) + Equipment Mana Bonus.

### Progression & XP
*Logic Location: `src/lib/progression.ts` -> `addCharacterExperience()`*
- **XP Curve**: Quadratic scaling: `XP_BASE + XP_LINEAR * levelOffset + XP_QUADRATIC * levelOffset^2`.
- **Level Up**: When XP exceeds the requirement, it calculates how many levels are gained and awards `STAT_POINTS_PER_LEVEL` (3) per level.

---

## 4. Item & Equipment System

### Slot Compatibility
*Logic Location: `src/lib/items.ts` -> `slotAccepts()`, `compatibleSlots()`*
- Items have a `slotType` (e.g., "helmet", "weapon").
- Characters have `EquipSlotId` (e.g., "helmet", "special1").
- A character can only equip an item if the slot's `accepts` property matches the item's `slotType`.

### Rarity & Visuals
*Logic Location: `src/lib/items.ts` -> `rarityColor()`*
- Colors are mapped to rarity strings (uncommon, rare, epic, legendary).

---

## 5. Expedition System Logic

This is the most complex system in the game. It follows a state machine flow.

### Flow: Offer -> Queue -> Active
1.  **Offer Generation**: Based on `locationId`, `difficulty`, and character level. Offers are unique per cycle/difficulty.
2.  **Queueing**: Characters can queue up to 3 expeditions. These are stored in `ExpeditionQueueEntry`.
3.  **Activation**: When an expedition starts, it moves from the Queue to `ActiveExpedition`. It calculates a `durationSec` based on difficulty multipliers (e.g., Hard = 30 mins).

### Difficulty Multipliers
*Logic Location: `src/lib/expeditions.ts` -> `DIFFICULTY_CONFIG`*
- **Easy**: 0.7x Enemy, 0.7x Reward, 5m Duration.
- **Normal**: 1.0x Enemy, 1.0x Reward, 15m Duration.
- **Hard**: 1.35x Enemy, 1.5x Reward, 30m Duration.
- **Dangerous**: 1.75x Enemy, 2.2x Reward, 45m Duration.

### Loot & Enemies
- **Enemy Pool**: Defined in `ExpeditionOffer` as a JSON array of enemy slugs.
- **Loot Calculation**: Based on rarity weights defined per difficulty (e.g., "Dangerous" has higher weight for "Legendary").

---

## 6. Interaction Flow (Server Actions)
*Location: `src/app/actions/`*
All mutations follow this pattern:
1.  **Auth Check**: Verify user session via `lib/auth`.
2.  **Validation**: Validate inputs against schema requirements in `lib/validators`.
3.  **Prisma Mutation**: Update the database.
4.  **Side Effects**: Trigger progression updates, inventory changes, or audit logs.

---

## 7. Instructions for Prompt Agents
When asked to modify a system:
1.  **Identify the Logic Source**: Always check `src/lib` first to see how the math/logic is handled before touching UI components.
2.  **Check Data Models**: Verify if new fields are needed in `prisma/schema.prisma`. If so, remind the user that a migration is required.
3.  **Maintain Stat Integrity**: Any change to character attributes or item bonuses must be reflected in `src/lib/items.ts` -> `deriveStats()`.
4.  **Expedition State**: Ensure any new expedition types respect the existing Offer -> Queue -> Active state machine.
