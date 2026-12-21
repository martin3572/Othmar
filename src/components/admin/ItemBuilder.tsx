"use client";

import { useMemo, useState } from "react";
import { ItemHoverCard } from "@/components/items/ItemHoverCard";
import { Panel } from "@/components/ui/Panel";
import {
  allowedSubcategories,
  allowedTypes,
  DAMAGE_TYPES,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  LOOT_SOURCE_TYPES,
  RARITIES,
  isArmorCategory,
  validateCategoryCombo,
} from "@/lib/item-schema";
import {
  emptyItemInput,
  inputFromDTO,
  type ItemDefinitionDTO,
  type ItemInput,
  type ItemModifierInput,
  type LootSourceInput,
  type VendorItemInput,
} from "@/lib/item-contracts";
import { previewTooltip } from "@/lib/item-preview";

type Props = {
  initialItems: ItemDefinitionDTO[];
  vendors: { id: string; name: string }[];
};

const COMMON_BONUSES = [
  { label: "Attack", statKey: "attackBonus" },
  { label: "Defense", statKey: "defenseBonus" },
  { label: "Health", statKey: "hpBonus" },
  { label: "Mana", statKey: "manaBonus" },
  { label: "Crit %", statKey: "critBonus" },
  { label: "Evasion %", statKey: "evasionBonus" },
  { label: "Strength", statKey: "strength" },
  { label: "Agility", statKey: "agility" },
  { label: "Intelligence", statKey: "intelligence" },
  { label: "Endurance", statKey: "endurance" },
  { label: "Luck", statKey: "luck" },
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function numberField(value: string, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function makeModifier(statKey = "attackBonus"): ItemModifierInput {
  return { statKey, valueType: "flat", value: 1, scope: "equipped", perkName: "", perkDescription: "", sortOrder: 0 };
}

function makeLoot(): LootSourceInput {
  return { sourceType: "enemy", sourceId: "", dropChance: 0.05, minQty: 1, maxQty: 1, biomeOrLocationId: "", conditionsJson: {} };
}

function makeVendor(vendorId: string): VendorItemInput {
  return { vendorId, stockChance: 1, minQty: 1, maxQty: 1, priceOverrideMinor: null, restockRule: "daily" };
}

export function ItemBuilder({ initialItems, vendors }: Props) {
  const [items, setItems] = useState(initialItems);
  const [selectedId, setSelectedId] = useState<string | null>(initialItems[0]?.id ?? null);
  const [draft, setDraft] = useState<ItemInput>(() => (initialItems[0] ? inputFromDTO(initialItems[0]) : emptyItemInput()));
  const [slugTouched, setSlugTouched] = useState(Boolean(initialItems[0]?.slug));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"icon" | "cardArt" | null>(null);

  const preview = useMemo(() => previewTooltip(draft), [draft]);
  const comboErrors = useMemo(() => validateCategoryCombo(draft), [draft]);
  const typeOptions = allowedTypes(draft.category);
  const subcategoryOptions = allowedSubcategories(draft.category);

  function patch(partial: Partial<ItemInput>) {
    setDraft((prev) => ({ ...prev, ...partial }));
    setNotice(null);
  }

  function changeCategory(category: string) {
    const type = allowedTypes(category)[0] ?? null;
    const subcategory = category === "off_hand" ? "shield" : (allowedSubcategories(category)[0] ?? null);
    patch({
      category,
      type,
      subcategory,
      weaponStats: category === "weapon" ? draft.weaponStats ?? { damageMin: 1, damageMax: 3, damageType: "slash", critChance: 0 } : null,
      armorStats: isArmorCategory(category) ? draft.armorStats ?? { armor: 1, movementSpeedMultiplier: 1, evasionChance: 0 } : null,
      offHandStats: category === "off_hand" ? draft.offHandStats ?? { armor: 1, blockChance: 0, blockValue: 0, ward: 0 } : null,
      special: category === "special_item" ? draft.special ?? { durationSec: null, isConsumable: false, targetScope: "self" } : null,
    });
  }

  function selectItem(id: string) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setSelectedId(id);
    setDraft(inputFromDTO(item));
    setSlugTouched(true);
    setErrors([]);
    setNotice(null);
  }

  function newItem() {
    setSelectedId(null);
    setDraft(emptyItemInput());
    setSlugTouched(false);
    setErrors([]);
    setNotice(null);
  }

  async function upload(file: File, slot: "icon" | "cardArt") {
    setUploading(slot);
    setErrors([]);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("slot", slot);
      const response = await fetch("/api/admin/items/upload", { method: "POST", body: form });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error ?? "Upload failed.");
      patch(slot === "icon" ? { iconUrl: payload.url } : { cardArtUrl: payload.url });
      setNotice(`${slot === "icon" ? "Icon" : "Card art"} uploaded.`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Upload failed."]);
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    const normalized: ItemInput = {
      ...draft,
      slug: (draft.slug || slugify(draft.name)).trim(),
      name: draft.name.trim(),
      currencyCode: (draft.currencyCode || "COP").toUpperCase(),
      buyPriceMinor: Math.max(0, Math.floor(draft.buyPriceMinor || 0)),
      sellPriceMinor: Math.max(0, Math.floor(draft.sellPriceMinor || 0)),
      inventorySlots: Math.max(1, Math.floor(draft.inventorySlots || 1)),
      maxStackSize: Math.max(1, Math.floor(draft.maxStackSize || 1)),
      durability: Math.max(0, Math.floor(draft.durability ?? 100)),
    };

    const localErrors = validateCategoryCombo(normalized);
    if (!normalized.name) localErrors.push("Name is required.");
    if (!normalized.slug) localErrors.push("Slug could not be generated from name.");
    if (localErrors.length) {
      setErrors(localErrors);
      return;
    }

    setSaving(true);
    setErrors([]);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedId ?? undefined, item: normalized }),
      });
      const payload = (await response.json()) as { item?: ItemDefinitionDTO; errors?: string[]; error?: string };
      if (!response.ok || !payload.item) throw new Error(payload.errors?.join(" | ") ?? payload.error ?? "Save failed.");
      const saved = payload.item;
      setItems((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)]);
      setSelectedId(saved.id);
      setDraft(inputFromDTO(saved));
      setSlugTouched(true);
      setNotice(`Saved ${saved.name} (${saved.status}).`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Save failed."]);
    } finally {
      setSaving(false);
    }
  }

  function updateModifier(index: number, partial: Partial<ItemModifierInput>) {
    patch({ modifiers: draft.modifiers.map((m, i) => (i === index ? { ...m, ...partial } : m)) });
  }
  function updateLoot(index: number, partial: Partial<LootSourceInput>) {
    patch({ lootSources: draft.lootSources.map((l, i) => (i === index ? { ...l, ...partial } : l)) });
  }
  function updateVendor(index: number, partial: Partial<VendorItemInput>) {
    patch({ vendorItems: draft.vendorItems.map((v, i) => (i === index ? { ...v, ...partial } : v)) });
  }

  const primaryVendor = vendors[0]?.id ?? "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">Admin / Restricted</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">Item Template Builder</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
            Create item templates quickly. The game uses these templates for shop stock, loot and item stats; actual dropped/bought items are generated from them.
          </p>
        </div>
        <button type="button" className="btn-secondary px-4 py-2" onClick={newItem}>+ New template</button>
      </div>

      {errors.length ? (
        <div className="rounded-sm border border-rust/50 bg-rust/10 px-4 py-3 text-sm text-[#f0c4b4]">
          <p className="font-semibold">Fix these before saving:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">{errors.map((error, index) => <li key={`${error}-${index}`}>{error}</li>)}</ul>
        </div>
      ) : null}
      {notice ? <div className="rounded-sm border border-bronze/30 bg-bronze/10 px-4 py-2 text-sm text-[#e8dcc5]">{notice}</div> : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="p-5 sm:p-6 space-y-6">
          <label className="block">
            <span className="label">Existing templates</span>
            <select className="field" value={selectedId ?? ""} onChange={(e) => (e.target.value ? selectItem(e.target.value) : newItem())}>
              <option value="">- Unsaved draft -</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {item.rarity} · Lv {item.requiredLevel} · {item.status}</option>
              ))}
            </select>
          </label>

          <section className="space-y-4">
            <SectionTitle title="Template" hint="Only the fields needed to define what this item is." />
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Name</span>
                <input className="field" value={draft.name} onChange={(e) => {
                  const name = e.target.value;
                  patch({ name, ...(slugTouched ? {} : { slug: slugify(name) }) });
                }} placeholder="Worn Double-Bitted Axe" />
              </label>
              <label>
                <span className="label">Slug (auto)</span>
                <input className="field" value={draft.slug} onChange={(e) => { setSlugTouched(true); patch({ slug: slugify(e.target.value) }); }} placeholder="worn-double-bitted-axe" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className="label">Category</span>
                <select className="field" value={draft.category} onChange={(e) => changeCategory(e.target.value)}>
                  {ITEM_CATEGORIES.map((category) => <option key={category} value={category}>{category.replaceAll("_", " ")}</option>)}
                </select>
              </label>
              <label>
                <span className="label">Type</span>
                <select className="field" value={draft.type ?? ""} disabled={!typeOptions.length} onChange={(e) => {
                  const type = e.target.value;
                  patch({ type, subcategory: draft.category === "off_hand" ? type : (allowedSubcategories(draft.category)[0] ?? null) });
                }}>
                  {!typeOptions.length ? <option value="">Not used</option> : null}
                  {typeOptions.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                <span className="label">Slot / subtype</span>
                <select className="field" value={draft.subcategory ?? ""} disabled={!subcategoryOptions.length} onChange={(e) => {
                  const subcategory = e.target.value;
                  patch({ subcategory, type: draft.category === "off_hand" ? subcategory : draft.type });
                }}>
                  {!subcategoryOptions.length ? <option value="">Not used</option> : null}
                  {subcategoryOptions.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}
                </select>
              </label>
              <label>
                <span className="label">Rarity</span>
                <select className="field" value={draft.rarity} onChange={(e) => patch({ rarity: e.target.value })}>
                  {RARITIES.map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label>
                <span className="label">Required level</span>
                <input className="field" type="number" min={1} value={draft.requiredLevel} onChange={(e) => patch({ requiredLevel: Math.max(1, Math.floor(numberField(e.target.value, 1))) })} />
              </label>
              <label>
                <span className="label">Status</span>
                <select className="field" value={draft.status} onChange={(e) => patch({ status: e.target.value })}>
                  {ITEM_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label className="sm:col-span-1">
                <span className="label">Icon URL</span>
                <input className="field" value={draft.iconUrl ?? ""} onChange={(e) => patch({ iconUrl: e.target.value })} placeholder="/uploads/items/..." />
              </label>
            </div>
            <label className="block">
              <span className="label">Flavor text (optional)</span>
              <textarea className="field min-h-20 resize-y" value={draft.flavorText ?? ""} onChange={(e) => patch({ flavorText: e.target.value })} placeholder="Short in-world description shown on hover." />
            </label>
            {comboErrors.length ? <p className="text-xs text-[#e0a08a]">{comboErrors.join(" ")}</p> : null}
          </section>

          <section className="space-y-4 border-t border-line/60 pt-5">
            <SectionTitle title="Base Stats" hint="The core stats this template gives. Keep it simple; bonuses below add extra rolls/modifiers." />
            {draft.category === "weapon" && draft.weaponStats ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label>
                  <span className="label">Damage min</span>
                  <input className="field" type="number" min={0} value={draft.weaponStats.damageMin} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, damageMin: numberField(e.target.value) } })} />
                </label>
                <label>
                  <span className="label">Damage max</span>
                  <input className="field" type="number" min={0} value={draft.weaponStats.damageMax} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, damageMax: numberField(e.target.value) } })} />
                </label>
                <label>
                  <span className="label">Damage type</span>
                  <select className="field" value={draft.weaponStats.damageType} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, damageType: e.target.value } })}>
                    {DAMAGE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
                <label>
                  <span className="label">Weapon crit %</span>
                  <input className="field" type="number" min={0} max={100} step="0.1" value={draft.weaponStats.critChance} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, critChance: numberField(e.target.value) } })} />
                </label>
              </div>
            ) : null}

            {isArmorCategory(draft.category) && draft.armorStats ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <label><span className="label">Armor</span><input className="field" type="number" min={0} value={draft.armorStats.armor} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, armor: numberField(e.target.value) } })} /></label>
                <label><span className="label">Evasion %</span><input className="field" type="number" min={0} max={100} step="0.1" value={draft.armorStats.evasionChance} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, evasionChance: numberField(e.target.value) } })} /></label>
                <label><span className="label">Move speed multiplier</span><input className="field" type="number" min={0} step="0.01" value={draft.armorStats.movementSpeedMultiplier} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, movementSpeedMultiplier: numberField(e.target.value, 1) } })} /></label>
              </div>
            ) : null}

            {draft.category === "off_hand" && draft.offHandStats ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label><span className="label">Armor</span><input className="field" type="number" min={0} value={draft.offHandStats.armor} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, armor: numberField(e.target.value) } })} /></label>
                <label><span className="label">Block %</span><input className="field" type="number" min={0} max={100} step="0.1" value={draft.offHandStats.blockChance} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, blockChance: numberField(e.target.value) } })} /></label>
                <label><span className="label">Block value</span><input className="field" type="number" min={0} value={draft.offHandStats.blockValue} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, blockValue: numberField(e.target.value) } })} /></label>
                <label><span className="label">Ward</span><input className="field" type="number" min={0} step="0.01" value={draft.offHandStats.ward} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, ward: numberField(e.target.value) } })} /></label>
              </div>
            ) : null}

            {draft.category === "special_item" && draft.special ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <label><span className="label">Duration sec (0 = expedition)</span><input className="field" type="number" min={0} value={draft.special.durationSec ?? 0} onChange={(e) => patch({ special: { ...draft.special!, durationSec: numberField(e.target.value) } })} /></label>
                <label className="flex items-end gap-2 pb-2"><input type="checkbox" checked={draft.special.isConsumable} onChange={(e) => patch({ special: { ...draft.special!, isConsumable: e.target.checked } })} /><span className="label mb-0">Consumable</span></label>
                <label><span className="label">Target</span><select className="field" value={draft.special.targetScope} onChange={(e) => patch({ special: { ...draft.special!, targetScope: e.target.value } })}><option value="self">self</option><option value="party">party</option><option value="expedition_run">expedition run</option></select></label>
              </div>
            ) : null}
          </section>

          <section className="space-y-4 border-t border-line/60 pt-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle title="Bonus Modifiers" hint="Extra stats/perks applied by this template. Use equipped flat bonuses for normal gear." />
              <button type="button" className="btn-secondary px-3 py-1.5 text-[10px]" onClick={() => patch({ modifiers: [...draft.modifiers, makeModifier()] })}>+ Add bonus</button>
            </div>
            {draft.modifiers.length === 0 ? <p className="text-sm text-[#8d7f6a]">No bonus modifiers. Add one for stats like +Attack, +HP, +Crit, etc.</p> : null}
            <div className="space-y-3">
              {draft.modifiers.map((mod, index) => (
                <div key={index} className="grid gap-3 rounded-sm border border-line/60 bg-[#0d1118]/45 p-3 sm:grid-cols-[minmax(0,1.2fr)_120px_minmax(0,1fr)_auto]">
                  <label>
                    <span className="label">Stat</span>
                    <input className="field" list={`stat-keys-${index}`} value={mod.statKey} onChange={(e) => updateModifier(index, { statKey: e.target.value })} placeholder="attackBonus" />
                    <datalist id={`stat-keys-${index}`}>{COMMON_BONUSES.map((bonus) => <option key={bonus.statKey} value={bonus.statKey}>{bonus.label}</option>)}</datalist>
                  </label>
                  <label>
                    <span className="label">Value</span>
                    <input className="field" type="number" step="0.1" value={mod.value} onChange={(e) => updateModifier(index, { value: numberField(e.target.value) })} />
                  </label>
                  <label>
                    <span className="label">Scope</span>
                    <select className="field" value={mod.scope} onChange={(e) => updateModifier(index, { scope: e.target.value })}>
                      <option value="equipped">equipped</option>
                      <option value="on_hit">on hit</option>
                      <option value="expedition">expedition</option>
                      <option value="passive_perk">passive perk</option>
                    </select>
                  </label>
                  <div className="flex items-end">
                    <button type="button" className="text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ modifiers: draft.modifiers.filter((_, i) => i !== index) })}>Remove</button>
                  </div>
                  {mod.scope === "passive_perk" ? (
                    <div className="grid gap-3 sm:col-span-4 sm:grid-cols-2">
                      <label><span className="label">Perk name</span><input className="field" value={mod.perkName ?? ""} onChange={(e) => updateModifier(index, { perkName: e.target.value })} /></label>
                      <label><span className="label">Perk description</span><input className="field" value={mod.perkDescription ?? ""} onChange={(e) => updateModifier(index, { perkDescription: e.target.value })} /></label>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4 border-t border-line/60 pt-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle title="Shop / Loot (optional)" hint="Only set this when the template should appear in shop stock or drop tables." />
              <button type="button" className="text-xs uppercase tracking-[0.14em] text-[#a8895a] hover:text-[#f0d9a8]" onClick={() => setShowAdvanced((v) => !v)}>
                {showAdvanced ? "Hide details" : "Show details"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary px-3 py-2" disabled={!primaryVendor || draft.vendorItems.length > 0} onClick={() => primaryVendor && patch({ vendorItems: [makeVendor(primaryVendor)] })}>
                {draft.vendorItems.length > 0 ? "In Rusty Anvil pool" : "Add to Rusty Anvil"}
              </button>
              <button type="button" className="btn-secondary px-3 py-2" onClick={() => patch({ lootSources: [...draft.lootSources, makeLoot()] })}>+ Add loot source</button>
              {draft.vendorItems.length > 0 ? <button type="button" className="px-3 py-2 text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ vendorItems: [] })}>Remove from shop</button> : null}
            </div>

            {draft.vendorItems.map((entry, index) => (
              <div key={`vendor-${index}`} className="rounded-sm border border-line/60 bg-[#0d1118]/45 p-3">
                <p className="mb-3 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">Rusty Anvil stock rule</p>
                <div className="grid gap-3 sm:grid-cols-4">
                  <label className={showAdvanced ? "" : "sm:col-span-2"}>
                    <span className="label">Stock chance (0-1)</span>
                    <input className="field" type="number" min={0} max={1} step="0.01" value={entry.stockChance} onChange={(e) => updateVendor(index, { stockChance: numberField(e.target.value, 1) })} />
                  </label>
                  <label className={showAdvanced ? "" : "sm:col-span-2"}>
                    <span className="label">Price override (minor, optional)</span>
                    <input className="field" type="number" min={0} value={entry.priceOverrideMinor ?? ""} onChange={(e) => updateVendor(index, { priceOverrideMinor: e.target.value === "" ? null : Math.floor(numberField(e.target.value)) })} placeholder="Auto" />
                  </label>
                  {showAdvanced ? (
                    <>
                      <label><span className="label">Vendor</span><select className="field" value={entry.vendorId} onChange={(e) => updateVendor(index, { vendorId: e.target.value })}>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</select></label>
                      <label><span className="label">Restock rule</span><input className="field" value={entry.restockRule} onChange={(e) => updateVendor(index, { restockRule: e.target.value })} /></label>
                      <label><span className="label">Min qty</span><input className="field" type="number" min={0} value={entry.minQty} onChange={(e) => updateVendor(index, { minQty: Math.max(0, Math.floor(numberField(e.target.value, 1))) })} /></label>
                      <label><span className="label">Max qty</span><input className="field" type="number" min={0} value={entry.maxQty} onChange={(e) => updateVendor(index, { maxQty: Math.max(0, Math.floor(numberField(e.target.value, 1))) })} /></label>
                    </>
                  ) : null}
                </div>
              </div>
            ))}

            {draft.lootSources.map((source, index) => (
              <div key={`loot-${index}`} className="rounded-sm border border-line/60 bg-[#0d1118]/45 p-3">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">Loot source</p>
                  <button type="button" className="text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ lootSources: draft.lootSources.filter((_, i) => i !== index) })}>Remove</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label><span className="label">Source type</span><select className="field" value={source.sourceType} onChange={(e) => updateLoot(index, { sourceType: e.target.value })}>{LOOT_SOURCE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
                  <label><span className="label">Source id</span><input className="field" value={source.sourceId} onChange={(e) => updateLoot(index, { sourceId: e.target.value })} placeholder="enemy_or_chest_id" /></label>
                  <label><span className="label">Drop chance (0-1)</span><input className="field" type="number" min={0} max={1} step="0.01" value={source.dropChance} onChange={(e) => updateLoot(index, { dropChance: numberField(e.target.value) })} /></label>
                  <label><span className="label">Max qty</span><input className="field" type="number" min={0} value={source.maxQty} onChange={(e) => updateLoot(index, { maxQty: Math.max(0, Math.floor(numberField(e.target.value, 1))) })} /></label>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-4 border-t border-line/60 pt-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle title="Art & Save" hint="Upload icon/card art and publish when ready." />
              <button type="button" className="btn-primary px-6" disabled={saving} onClick={() => void save()}>
                {saving ? "Saving..." : selectedId ? "Save template" : "Create template"}
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["icon", "cardArt"] as const).map((slot) => (
                <label key={slot} className="flex flex-col items-center justify-center rounded-sm border border-dashed border-line/70 bg-[#0d1118]/40 px-4 py-5 text-center transition-colors hover:border-bronze/50" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) void upload(file, slot); }}>
                  <span className="label">{slot === "icon" ? "Icon (PNG/WebP)" : "Card art (optional)"}</span>
                  {slot === "icon" && draft.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.iconUrl} alt="Icon preview" className="mb-3 h-20 w-20 object-contain" />
                  ) : null}
                  {slot === "cardArt" && draft.cardArtUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.cardArtUrl} alt="Card art preview" className="mb-3 max-h-24 object-contain" />
                  ) : null}
                  <input type="file" accept="image/png,image/webp" className="text-xs text-[#a89b88] file:mr-3 file:rounded-sm file:border file:border-line file:bg-[#151b24] file:px-3 file:py-1.5 file:text-[#e8dcc5]" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file, slot); }} />
                  <span className="mt-2 text-[10px] text-[#7f7668]">{uploading === slot ? "Uploading..." : "Drop file or choose one."}</span>
                </label>
              ))}
            </div>

            {showAdvanced ? (
              <div className="grid gap-4 rounded-sm border border-line/60 bg-[#0d1118]/35 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label><span className="label">Buy price (minor)</span><input className="field" type="number" min={0} value={draft.buyPriceMinor} onChange={(e) => patch({ buyPriceMinor: Math.max(0, Math.floor(numberField(e.target.value))) })} /></label>
                <label><span className="label">Sell price (minor)</span><input className="field" type="number" min={0} value={draft.sellPriceMinor} onChange={(e) => patch({ sellPriceMinor: Math.max(0, Math.floor(numberField(e.target.value))) })} /></label>
                <label><span className="label">Inventory slots</span><input className="field" type="number" min={1} value={draft.inventorySlots} onChange={(e) => patch({ inventorySlots: Math.max(1, Math.floor(numberField(e.target.value, 1))) })} /></label>
                <label><span className="label">Durability (0 = infinite)</span><input className="field" type="number" min={0} value={draft.durability} onChange={(e) => patch({ durability: Math.max(0, Math.floor(numberField(e.target.value, 100))) })} /></label>
              </div>
            ) : null}
          </section>
        </Panel>

        <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <div>
            <p className="mb-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">Live hover preview · {preview.tier}</p>
            <ItemHoverCard name={draft.name} iconUrl={draft.iconUrl} tooltip={preview} />
            {draft.cardArtUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.cardArtUrl} alt="Card art" className="mt-3 w-full rounded-sm border border-line/70 object-contain" />
            ) : null}
          </div>
          <Panel className="p-4 text-xs leading-relaxed text-[#8d7f6a]">
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">Template notes</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Slug is auto-made from name and used as the stable ID.</li>
              <li>Published weapon templates can appear in Rusty Anvil when level is within player ±2.</li>
              <li>Bonuses are saved as item modifiers; weapon damage comes from Base Stats.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.22em] text-[#a8895a]">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#8d7f6a]">{hint}</p>
    </div>
  );
}
