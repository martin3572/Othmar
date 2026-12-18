# Othmar – Item System Design (Normalized Schema + Admin Item Builder)

> Capacity is **strictly slot-based** (`inventory_slots`). No mass/capacity-by-mass field exists anywhere.

> For cross-system build rules, UI behavior, combat integration, quests, NPCs, vendors, and the
> implementation order, use `GAME-SYSTEM-GUIDE.md`.

> **Runtime note:** The PostgreSQL DDL below is a design reference, not the deployed schema.
> The current application uses SQLite through Prisma; `prisma/schema.prisma` is authoritative.
> See `SYSTEM-REFERENCE.md` for current behavior and known item-system limitations.

---

## 1. ERD / table overview

```
users ──< user_roles
  │
  ├──< items.created_by / updated_by
  │        ├──< item_translations
  │        ├──< weapon_stats        (category = weapon)
  │        ├──< armor_stats         (category in helmet/chest/legs/boots/gloves)
  │        ├──< off_hand_stats      (category = off_hand)
  │        ├──< special_item_properties (category = special_item)
  │        ├──< item_modifiers
  │        ├──< vendor_items >── vendors
  │        └──< loot_sources
  └──< audit_logs (actor_id)
```

Key design points:
- `items` is the canonical definition; all variable/combat data lives in typed child tables so tooltip queries are single-table joins and invalid combinations are impossible via composite FK + CHECK.
- `items(id, category)` is `UNIQUE`; child tables carry a constrained `category` column and reference `(id, category)`. This enforces "weapon stats only on weapons" in the database, not just the app.
- `item_modifiers` is a repeater table (scalable, no column sprawl).
- `vendor_items` / `loot_sources` are relational repeaters with probability, qty ranges and JSON conditions.
- `users` + `user_roles` + `audit_logs` provide authorization and before/after snapshots.
- Draft/publish lifecycle via `items.status`.

---

## 2. PostgreSQL DDL

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enums -------------------------------------------------------------------
CREATE TYPE app_role        AS ENUM ('player','moderator','admin');
CREATE TYPE item_category   AS ENUM ('helmet','chest','legs','boots','gloves','weapon','off_hand','special_item');
CREATE TYPE item_type       AS ENUM ('light','heavy','sword','axe','staff','dagger','bow','shield','relic');
CREATE TYPE item_subcategory AS ENUM ('one_hand','two_hand','shield','relic');
CREATE TYPE item_rarity     AS ENUM ('basic','common','uncommon','rare','epic','legendary');
CREATE TYPE item_status     AS ENUM ('draft','published','archived');
CREATE TYPE damage_type     AS ENUM ('slash','pierce','blunt','magic');
CREATE TYPE value_type      AS ENUM ('flat','percent_add','percent_mult');
CREATE TYPE modifier_scope  AS ENUM ('equipped','on_hit','expedition','passive_perk');
CREATE TYPE loot_source_type AS ENUM ('enemy','chest','node','quest','event');
CREATE TYPE target_scope    AS ENUM ('self','party','expedition_run');
CREATE TYPE audit_action    AS ENUM ('INSERT','UPDATE','DELETE');

-- Users & roles -----------------------------------------------------------
CREATE TABLE users (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username     text NOT NULL UNIQUE,
  display_name text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      app_role NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);

-- Core item ---------------------------------------------------------------
CREATE TABLE items (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name             text NOT NULL,
  flavor_text      text,
  category         item_category NOT NULL,
  type             item_type,
  subcategory      item_subcategory,
  rarity           item_rarity NOT NULL DEFAULT 'basic',
  required_level   integer NOT NULL DEFAULT 1 CHECK (required_level >= 1),
  inventory_slots  integer NOT NULL DEFAULT 1 CHECK (inventory_slots BETWEEN 1 AND 8),
  max_stack_size   integer NOT NULL DEFAULT 1 CHECK (max_stack_size >= 1),
  currency_code    text NOT NULL DEFAULT 'COP' CHECK (length(currency_code) = 3),
  buy_price_minor  bigint NOT NULL DEFAULT 0 CHECK (buy_price_minor >= 0),
  sell_price_minor bigint NOT NULL DEFAULT 0 CHECK (sell_price_minor >= 0),
  status           item_status NOT NULL DEFAULT 'draft',
  icon_url         text,
  card_art_url     text,
  created_by       uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by       uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, category),
  CONSTRAINT items_category_combo CHECK (
       (category IN ('helmet','chest','legs','boots','gloves')
          AND type IN ('light','heavy') AND subcategory IS NULL)
    OR (category = 'weapon'
          AND type IN ('sword','axe','staff','dagger','bow')
          AND subcategory IN ('one_hand','two_hand'))
    OR (category = 'off_hand'
          AND subcategory IN ('shield','relic')
          AND (type IS NULL OR type = subcategory::text::item_type))
    OR (category = 'special_item'
          AND type IS NULL AND subcategory IS NULL)
  )
);

CREATE TABLE item_translations (
  item_id     uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  locale      text NOT NULL CHECK (length(locale) BETWEEN 2 AND 10),
  name        text NOT NULL,
  flavor_text text,
  PRIMARY KEY (item_id, locale)
);

-- Typed stat child tables (composite FK enforces category) ----------------
CREATE TABLE weapon_stats (
  item_id       uuid PRIMARY KEY,
  category      item_category NOT NULL DEFAULT 'weapon' CHECK (category = 'weapon'),
  damage_min    integer NOT NULL CHECK (damage_min >= 0),
  damage_max    integer NOT NULL CHECK (damage_max >= damage_min),
  damage_type   damage_type NOT NULL,
  attack_speed  numeric(5,2) NOT NULL CHECK (attack_speed > 0),
  crit_chance   numeric(5,2) NOT NULL DEFAULT 0 CHECK (crit_chance BETWEEN 0 AND 100),
  FOREIGN KEY (item_id, category) REFERENCES items(id, category) ON DELETE CASCADE
);

CREATE TABLE armor_stats (
  item_id                   uuid PRIMARY KEY,
  category                  item_category NOT NULL
                              CHECK (category IN ('helmet','chest','legs','boots','gloves')),
  armor                     integer NOT NULL DEFAULT 0 CHECK (armor >= 0),
  movement_speed_multiplier numeric(4,3) NOT NULL DEFAULT 1.000
                              CHECK (movement_speed_multiplier > 0),
  evasion_chance            numeric(5,2) NOT NULL DEFAULT 0
                              CHECK (evasion_chance BETWEEN 0 AND 100),
  FOREIGN KEY (item_id, category) REFERENCES items(id, category) ON DELETE CASCADE
);

CREATE TABLE off_hand_stats (
  item_id       uuid PRIMARY KEY,
  category      item_category NOT NULL DEFAULT 'off_hand' CHECK (category = 'off_hand'),
  armor         integer NOT NULL DEFAULT 0 CHECK (armor >= 0),
  block_chance  numeric(5,2) NOT NULL DEFAULT 0 CHECK (block_chance BETWEEN 0 AND 100),
  block_value   integer NOT NULL DEFAULT 0 CHECK (block_value >= 0),
  ward          numeric(6,2) NOT NULL DEFAULT 0 CHECK (ward >= 0),
  FOREIGN KEY (item_id, category) REFERENCES items(id, category) ON DELETE CASCADE
);

CREATE TABLE special_item_properties (
  item_id        uuid PRIMARY KEY,
  category       item_category NOT NULL DEFAULT 'special_item' CHECK (category = 'special_item'),
  duration_sec   integer CHECK (duration_sec IS NULL OR duration_sec >= 0),
  is_consumable  boolean NOT NULL DEFAULT false,
  target_scope   target_scope NOT NULL DEFAULT 'self',
  FOREIGN KEY (item_id, category) REFERENCES items(id, category) ON DELETE CASCADE
);

-- Modifiers / perks -------------------------------------------------------
CREATE TABLE item_modifiers (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id         uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  stat_key        text NOT NULL CHECK (length(stat_key) BETWEEN 1 AND 64),
  value_type      value_type NOT NULL,
  value           numeric(12,4) NOT NULL,
  scope           modifier_scope NOT NULL DEFAULT 'equipped',
  perk_name       text,
  perk_description text,
  sort_order      integer NOT NULL DEFAULT 0
);

-- Economy -----------------------------------------------------------------
CREATE TABLE vendors (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  location_id   text,
  currency_code text NOT NULL DEFAULT 'COP' CHECK (length(currency_code) = 3)
);

CREATE TABLE vendor_items (
  vendor_id          uuid NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  item_id            uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  stock_chance       numeric(4,3) NOT NULL DEFAULT 1.000 CHECK (stock_chance BETWEEN 0 AND 1),
  min_qty            integer NOT NULL DEFAULT 1 CHECK (min_qty >= 0),
  max_qty            integer NOT NULL CHECK (max_qty >= min_qty),
  price_override_minor bigint CHECK (price_override_minor IS NULL OR price_override_minor >= 0),
  restock_rule       text NOT NULL DEFAULT 'daily',
  PRIMARY KEY (vendor_id, item_id)
);

-- Drops --------------------------------------------------------------------
CREATE TABLE loot_sources (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id            uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  source_type        loot_source_type NOT NULL,
  source_id          text NOT NULL,             -- 'wolf', 'blue_marked_boar', 'ruin_cache'
  drop_chance        numeric(4,3) NOT NULL CHECK (drop_chance BETWEEN 0 AND 1),
  min_qty            integer NOT NULL DEFAULT 1 CHECK (min_qty >= 0),
  max_qty            integer NOT NULL CHECK (max_qty >= min_qty),
  biome_or_location_id text,
  conditions_json    jsonb NOT NULL DEFAULT '{}'::jsonb  -- {"minLevel":5,"difficulty":"hard"}
);

-- Audit -------------------------------------------------------------------
CREATE TABLE audit_logs (
  id          bigserial PRIMARY KEY,
  table_name  text NOT NULL,
  record_id   uuid NOT NULL,
  action      audit_action NOT NULL,
  actor_id    uuid REFERENCES users(id) ON DELETE SET NULL,
  before_json jsonb,
  after_json  jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION app_audit_trigger() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE actor uuid;
BEGIN
  actor := NULLIF(current_setting('app.current_user_id', true), '')::uuid;
  IF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs(table_name,record_id,action,actor_id,before_json)
    VALUES (TG_TABLE_NAME, OLD.id::uuid, 'DELETE', actor, to_jsonb(OLD));
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs(table_name,record_id,action,actor_id,before_json,after_json)
    VALUES (TG_TABLE_NAME, OLD.id::uuid, 'UPDATE', actor, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSE
    INSERT INTO audit_logs(table_name,record_id,action,actor_id,after_json)
    VALUES (TG_TABLE_NAME, NEW.id::uuid, 'INSERT', actor, to_jsonb(NEW));
    RETURN NEW;
  END IF;
END $$;

CREATE TRIGGER audit_items AFTER INSERT OR UPDATE OR DELETE ON items
  FOR EACH ROW EXECUTE FUNCTION app_audit_trigger();
CREATE TRIGGER audit_item_modifiers AFTER INSERT OR UPDATE OR DELETE ON item_modifiers
  FOR EACH ROW EXECUTE FUNCTION app_audit_trigger();
-- repeat for vendor_items, loot_sources, special_item_properties, *_stats

-- Authorization helper ----------------------------------------------------
CREATE OR REPLACE FUNCTION app_has_role(p_role app_role) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      AND ur.role = p_role
  );
$$;
CREATE OR REPLACE FUNCTION app_is_admin() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT app_has_role('admin');
$$;

-- Indexes -----------------------------------------------------------------
CREATE INDEX idx_items_category_type        ON items(category, type, subcategory);
CREATE INDEX idx_items_rarity_status        ON items(rarity, status);
CREATE INDEX idx_items_required_level       ON items(required_level);
CREATE INDEX idx_item_modifiers_stat        ON item_modifiers(stat_key, scope);
CREATE INDEX idx_vendor_items_item          ON vendor_items(item_id);
CREATE INDEX idx_loot_sources_item          ON loot_sources(item_id);
CREATE INDEX idx_loot_sources_source        ON loot_sources(source_type, source_id);
CREATE INDEX idx_loot_sources_conditions    ON loot_sources USING gin (conditions_json);
CREATE INDEX idx_audit_record_created       ON audit_logs(record_id, created_at DESC);
CREATE INDEX idx_user_roles_role            ON user_roles(role);

-- RLS: admin-only writes ---------------------------------------------------
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE loot_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE special_item_properties ENABLE ROW LEVEL SECURITY;

CREATE POLICY items_read ON items FOR SELECT TO authenticated
  USING (status = 'published' OR app_is_admin());
CREATE POLICY items_insert ON items FOR INSERT TO authenticated
  WITH CHECK (app_is_admin());
CREATE POLICY items_update ON items FOR UPDATE TO authenticated
  USING (app_is_admin()) WITH CHECK (app_is_admin());
CREATE POLICY items_delete ON items FOR DELETE TO authenticated
  USING (app_is_admin());

-- Repeat the write policies on child tables (read: authenticated; write: admin):
CREATE POLICY mods_read ON item_modifiers FOR SELECT TO authenticated USING (true);
CREATE POLICY mods_insert ON item_modifiers FOR INSERT TO authenticated WITH CHECK (app_is_admin());
CREATE POLICY mods_update ON item_modifiers FOR UPDATE TO authenticated USING (app_is_admin()) WITH CHECK (app_is_admin());
CREATE POLICY mods_delete ON item_modifiers FOR DELETE TO authenticated USING (app_is_admin());
-- ...same 4-policy pattern for vendor_items, loot_sources, special_item_properties, *_stats
```

Supabase variant: replace `NULLIF(current_setting('app.current_user_id', true), '')::uuid` with `auth.uid()` and reference `auth.users` from `users`/`user_roles`.

Rarity → live card frame mapping:

| rarity | UI tier |
|---|---|
| `basic` | basic/common |
| `common` | iron/slate |
| `uncommon` | copper |
| `rare` | silver |
| `epic` | gold |
| `legendary` | diamond |

---

## 3. TypeScript interfaces + JSONB-compatible representation

```ts
export type ItemCategory = 'helmet'|'chest'|'legs'|'boots'|'gloves'|'weapon'|'off_hand'|'special_item';
export type ItemType = 'light'|'heavy'|'sword'|'axe'|'staff'|'dagger'|'bow'|'shield'|'relic';
export type ItemSubcategory = 'one_hand'|'two_hand'|'shield'|'relic';
export type Rarity = 'basic'|'common'|'uncommon'|'rare'|'epic'|'legendary';
export type ItemStatus = 'draft'|'published'|'archived';
export type DamageType = 'slash'|'pierce'|'blunt'|'magic';
export type ValueType = 'flat'|'percent_add'|'percent_mult';
export type ModifierScope = 'equipped'|'on_hit'|'expedition'|'passive_perk';
export type LootSourceType = 'enemy'|'chest'|'node'|'quest'|'event';
export type TargetScope = 'self'|'party'|'expedition_run';
export type AppRole = 'player'|'moderator'|'admin';

export interface ItemRow {
  id: string; slug: string; name: string; flavorText: string | null;
  category: ItemCategory; type: ItemType | null; subcategory: ItemSubcategory | null;
  rarity: Rarity; requiredLevel: number; inventorySlots: number; maxStackSize: number;
  currencyCode: string; buyPriceMinor: number; sellPriceMinor: number;
  status: ItemStatus; iconUrl: string | null; cardArtUrl: string | null;
  createdBy: string | null; updatedBy: string | null;
}

export interface WeaponStats { damageMin: number; damageMax: number; damageType: DamageType; attackSpeed: number; critChance: number; }
export interface ArmorStats { armor: number; movementSpeedMultiplier: number; evasionChance: number; }
export interface OffHandStats { armor: number; blockChance: number; blockValue: number; ward: number; }
export interface SpecialProperties { durationSec: number | null; isConsumable: boolean; targetScope: TargetScope; }

export interface ItemModifier {
  id?: string; statKey: string; valueType: ValueType; value: number;
  scope: ModifierScope; perkName?: string | null; perkDescription?: string | null; sortOrder?: number;
}
export interface VendorItem {
  vendorId: string; stockChance: number; minQty: number; maxQty: number;
  priceOverrideMinor?: number | null; restockRule: string;
}
export interface LootSource {
  id?: string; sourceType: LootSourceType; sourceId: string;
  dropChance: number; minQty: number; maxQty: number;
  biomeOrLocationId?: string | null; conditionsJson: Record<string, unknown>;
}

/** Aggregate DTO used by builder, API and tooltip. JSONB-safe. */
export interface ItemDefinition extends ItemRow {
  translations: { locale: string; name: string; flavorText: string | null }[];
  weaponStats?: WeaponStats;
  armorStats?: ArmorStats;
  offHandStats?: OffHandStats;
  special?: SpecialProperties;
  modifiers: ItemModifier[];
  vendorItems: VendorItem[];
  lootSources: LootSource[];
  tooltips?: { base: string[]; perks: string[] }; // derived at read time
}

/** Single JSONB column alternative: items.definition_jsonb validated against this shape. */
export type ItemDefinitionJsonb = Omit<ItemDefinition, 'id'|'createdBy'|'updatedBy'>;

export function validateCategoryCombo(i: Pick<ItemDefinition,'category'|'type'|'subcategory'>): string[] {
  const e: string[] = [];
  if (['helmet','chest','legs','boots','gloves'].includes(i.category)) {
    if (!['light','heavy'].includes(i.type ?? '')) e.push('Armor type must be light or heavy.');
    if (i.subcategory) e.push('Armor cannot have a subcategory.');
  } else if (i.category === 'weapon') {
    if (!['sword','axe','staff','dagger','bow'].includes(i.type ?? '')) e.push('Invalid weapon type.');
    if (!['one_hand','two_hand'].includes(i.subcategory ?? '')) e.push('Weapon subcategory must be one_hand or two_hand.');
  } else if (i.category === 'off_hand') {
    if (!['shield','relic'].includes(i.subcategory ?? '')) e.push('Off-hand subcategory must be shield or relic.');
    if (i.type && i.type !== i.subcategory) e.push('Off-hand type must match its subcategory.');
  } else if (i.category === 'special_item') {
    if (i.type || i.subcategory) e.push('Special items have no type or subcategory.');
  }
  return e; // capacity is expressed only via inventorySlots
}
```

### API contract

**Option A – multipart (single request)**
```
POST /api/admin/items
Authorization: Bearer <session>   // requireRole('admin')
Content-Type: multipart/form-data

metadata: string  // JSON.stringify(CreateItemInput)
icon: File         // image/png|image/webp, <= 2 MB, >= 128px, transparency allowed
cardArt?: File     // image/png|image/webp, <= 5 MB
```
**Option B – presigned URL (two-step)**
```
POST /api/admin/items/uploads  -> { iconPutUrl, cardArtPutUrl, iconKey, cardArtKey, expiresAt }
PUT  <presigned URLs>          -> storage
POST /api/admin/items          -> JSON CreateItemInput with iconKey/cardArtKey
```
Server flow: `requireRole('admin')` → validate `CreateItemInput` + category combo → verify asset keys/Content-Type → transaction insert `items` + children + translations → set `created_by/updated_by` → audit trigger → revalidate cache. Responses: `201 { item }`, `400 { errors }`, `403 { error: 'forbidden' }`.

`CreateItemInput = Omit<ItemDefinition,'id'|'createdBy'|'updatedBy'|'status'> & { status?: ItemStatus; iconKey: string; cardArtKey?: string }`.

---

## 4. Seed records

### 1. Worn Double-Bitted Axe (Tier 1 starter, two-hand axe)
```ts
{
  slug: 'worn-double-bitted-axe', name: 'Worn Double-Bitted Axe', category: 'weapon',
  type: 'axe', subcategory: 'two_hand', rarity: 'common', requiredLevel: 1,
  inventorySlots: 2, maxStackSize: 1, currencyCode: 'COP', buyPriceMinor: 480, sellPriceMinor: 120,
  status: 'published', iconUrl: '/assets/weapons/worn_double_bitted_axe.png',
  weaponStats: { damageMin: 12, damageMax: 19, damageType: 'slash', attackSpeed: 1.15, critChance: 3 },
  modifiers: [
    { statKey: 'strength', valueType: 'flat', value: 2, scope: 'equipped' },
    { statKey: 'beast_damage_pct', valueType: 'percent_add', value: 5, scope: 'equipped',
      perkName: 'Cleave', perkDescription: '+5% damage to beasts.' }
  ],
  lootSources: [
    { sourceType: 'enemy', sourceId: 'wolf', dropChance: 0.08, minQty: 1, maxQty: 1, conditionsJson: { minLevel: 1 } },
    { sourceType: 'chest', sourceId: 'ruin_cache', dropChance: 0.03, minQty: 1, maxQty: 1, conditionsJson: {} }
  ],
  vendorItems: [{ vendorId: '<vesperfall-smith-uuid>', stockChance: 1, minQty: 1, maxQty: 1, restockRule: 'daily' }]
}
```

### 2. Rusted Bulwark Cuirass (heavy chest, reduced movement)
```ts
{
  slug: 'rusted-bulwark-cuirass', name: 'Rusted Bulwark Cuirass', category: 'chest',
  type: 'heavy', subcategory: null, rarity: 'uncommon', requiredLevel: 5,
  inventorySlots: 1, maxStackSize: 1, buyPriceMinor: 1600, sellPriceMinor: 400,
  status: 'published', iconUrl: '/assets/armor/rusted_bulwark_cuirass.png',
  armorStats: { armor: 18, movementSpeedMultiplier: 0.88, evasionChance: 1.5 },
  modifiers: [
    { statKey: 'constitution', valueType: 'flat', value: 3, scope: 'equipped' },
    { statKey: 'additional_evasion_chance', valueType: 'percent_add', value: 2, scope: 'equipped' }
  ],
  lootSources: [{ sourceType: 'enemy', sourceId: 'blue_marked_boar', dropChance: 0.05, minQty: 1, maxQty: 1, conditionsJson: { biome: 'mirewatch' } }]
}
```

### 3. Grave-Luck Relic (special_item, expedition run)
```ts
{
  slug: 'grave-luck-relic', name: 'Grave-Luck Relic', category: 'special_item',
  type: null, subcategory: null, rarity: 'rare', requiredLevel: 1,
  inventorySlots: 1, maxStackSize: 1, buyPriceMinor: 0, sellPriceMinor: 250,
  status: 'published', iconUrl: '/assets/special/grave_luck_relic.png',
  special: { durationSec: 0, isConsumable: false, targetScope: 'expedition_run' },
  modifiers: [
    { statKey: 'loot_find_pct', valueType: 'percent_add', value: 15, scope: 'expedition',
      perkName: 'Grave Luck', perkDescription: 'Loot chance +15% for the whole expedition.' },
    { statKey: 'gold_gain_pct', valueType: 'percent_add', value: 10, scope: 'expedition' }
  ],
  lootSources: [{ sourceType: 'event', sourceId: 'sunken_vaults_cache', dropChance: 0.02, minQty: 1, maxQty: 1, conditionsJson: { minLevel: 45 } }]
}
```

**Elixir note (same model):** `category: 'special_item'`, `special: { durationSec: 1800, isConsumable: true, targetScope: 'self' }`, modifier `{ statKey: 'strength', valueType: 'flat', value: 5, scope: 'equipped' }`, `maxStackSize: 5`, `inventorySlots: 1`.

---

## 5. Admin Item Builder UI specification

**Route:** `/admin/items` and `/admin/items/[id]`, guarded by middleware + `requireRole('admin')` on the page and every API call. Frontend hiding is UX only.

**State:**
```ts
type BuilderState = {
  draft: CreateItemInput;
  activeSection: 'identity'|'stats'|'modifiers'|'sources'|'vendor'|'art'|'publish';
  imageUpload: { icon?: File; cardArt?: File; iconPreviewUrl?: string; progress: number };
  validation: Record<string, string[]>;
  dirty: boolean;
};
```

**Components / behavior:**
- `<CategoryTypeSubcategorySelect>`: cascading dropdowns. Choosing `category` filters `type`; choosing `type` filters `subcategory`. Invalid combos are disabled/hidden and server validation repeats the same rules. No capacity-by-mass control is rendered.
- `<RaritySelect>`: sets frame tier live (basic/common, iron, copper, silver, gold, diamond).
- Dynamic stat sections:
  - `weapon` → damage min/max, damage type, attack speed, crit chance.
  - armor categories → armor, movement speed multiplier, evasion chance.
  - `off_hand` → armor, block chance, block value, ward.
  - `special_item` → duration sec, consumable toggle, target scope.
- Repeaters: `<ModifierRows>`, `<LootSourceRows>`, `<VendorItemRows>` with add/remove/reorder, numeric/probability validation (0–1, min ≤ max).
- `<ArtUploader>`: drag-drop/file picker, PNG/WebP only, transparency preserved, client preview, dimension/size checks (icon 128–512 px ≤ 2 MB; card ≤ 5 MB), then presigned PUT or multipart upload; stores returned `iconKey`/`cardArtKey`.
- `<LiveHoverCard>`: consumes the same `ItemDefinition` DTO as the game; shows icon, rarity frame, name, flavor text, base stats, and perk blocks grouped by scope. Updates on every keystroke.
- `<PublishBar>`: status `draft → published → archived`, save calls API with actor id; audit trigger records before/after JSON.

**In-game tooltip read path:** `getItemTooltip(itemId)` loads `items` + the one matching child stats table + `item_modifiers` (ordered by `sort_order`), maps rarity to tier, renders base stats and modifiers grouped by `scope`, and optionally hides `loot_sources`/`vendor_items` from players. The builder preview calls the exact same mapper, so admin preview = player tooltip.

---

## 6. Implementation notes for this repository

The project runs Next.js 16 + Prisma with SQLite. The PostgreSQL DDL above is a historical
design reference; it is not the shipped schema. The shipped implementation uses Prisma models:

- `User.role` (`player` / `moderator` / `admin`) plus `hasRole` / `requireAdmin` in `src/lib/auth.ts`. Every admin page and API route checks the role server-side; hiding the link in `TopBar` is UX only.
- `/admin/items` — admin-only builder page (`src/components/admin/ItemBuilder.tsx`).
- `POST/GET /api/admin/items` — admin-guarded JSON API, validation + transactional writes + audit snapshots.
- `POST /api/admin/items/upload` — admin-guarded PNG/WebP upload with MIME, magic-byte, size and dimension validation, saved under `public/uploads/items`.
- `src/lib/item-schema.ts` — enums, cascading dropdown rules, category/type/subcategory validation and rarity tiers.
- `src/lib/item-contracts.ts` — JSON-safe payload/DTO types (no `weight`).
- `src/lib/admin-items.ts` — server-side validation, save transaction and audit logging.
- `src/lib/item-preview.ts` — pure tooltip mapper shared by the inventory hover card and the live admin preview. It also supplies the three framed stat windows (damage/armor, speed/movement, crit/evasion) and the durability/price footer values.
- `src/components/items/ItemHoverCard.tsx` — renders the PNG rarity frame from `public/assets/UI` as a background and overlays text in the frame's built-in windows: required level, name, rarity/type, icon, three stats, bonuses/perks, and centered durability/price.
- `src/lib/item-bonuses.ts` — maps normalized item stats/modifiers onto the derived stats shown in the inventory panel.
- `prisma/seed.ts` — seeds the legacy starter items, the three realistic example items, an elixir, a vendor, and admin/player accounts. `Item.durability` is a new optional definition field; `0` renders as *Indestructible* in the hover footer.

The seed script can create development accounts. Do not rely on seeded credentials outside a
disposable local database, and never deploy shared seed credentials. Configure `AUTH_SECRET` in
the deployment environment before enabling production login.
