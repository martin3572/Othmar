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
  MODIFIER_SCOPES,
  RARITIES,
  TARGET_SCOPES,
  VALUE_TYPES,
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

type Section = "identity" | "stats" | "modifiers" | "sources" | "vendor" | "art" | "publish";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "stats", label: "Base Stats" },
  { id: "modifiers", label: "Modifiers" },
  { id: "sources", label: "Loot Sources" },
  { id: "vendor", label: "Vendors" },
  { id: "art", label: "Artwork" },
  { id: "publish", label: "Publish" },
];

const emptyModifier: ItemModifierInput = {
  statKey: "",
  valueType: "flat",
  value: 1,
  scope: "equipped",
  perkName: "",
  perkDescription: "",
};

const emptyLoot: LootSourceInput = {
  sourceType: "enemy",
  sourceId: "",
  dropChance: 0.05,
  minQty: 1,
  maxQty: 1,
  biomeOrLocationId: "",
  conditionsJson: {},
};

export function ItemBuilder({ initialItems, vendors }: Props) {
  const [items, setItems] = useState(initialItems);
  const [selectedId, setSelectedId] = useState<string | null>(initialItems[0]?.id ?? null);
  const [draft, setDraft] = useState<ItemInput>(() =>
    initialItems[0] ? inputFromDTO(initialItems[0]) : emptyItemInput(),
  );
  const [section, setSection] = useState<Section>("identity");
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"icon" | "cardArt" | null>(null);

  const preview = useMemo(() => previewTooltip(draft), [draft]);
  const comboErrors = useMemo(() => validateCategoryCombo(draft), [draft]);
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? id;

  function patch(partial: Partial<ItemInput>) {
    setDraft((prev) => ({ ...prev, ...partial }));
    setNotice(null);
  }

  function numberField(value: string, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function changeCategory(category: string) {
    const type = allowedTypes(category)[0] ?? null;
    const subcategory =
      category === "off_hand" ? "shield" : (allowedSubcategories(category, type)[0] ?? null);
    patch({
      category,
      type,
      subcategory,
      weaponStats: category === "weapon" ? draft.weaponStats ?? { damageMin: 1, damageMax: 2, damageType: "slash", attackSpeed: 1, critChance: 0 } : null,
      armorStats: isArmorCategory(category) ? draft.armorStats ?? { armor: 1, movementSpeedMultiplier: 1, evasionChance: 0 } : null,
      offHandStats: category === "off_hand" ? draft.offHandStats ?? { armor: 1, blockChance: 5, blockValue: 2, ward: 0 } : null,
      special: category === "special_item" ? draft.special ?? { durationSec: null, isConsumable: false, targetScope: "self" } : null,
    });
  }

  function selectItem(id: string) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setSelectedId(id);
    setDraft(inputFromDTO(item));
    setErrors([]);
    setNotice(null);
  }

  function newItem() {
    setSelectedId(null);
    setDraft(emptyItemInput());
    setErrors([]);
    setNotice(null);
    setSection("identity");
  }

  async function upload(file: File, slot: "icon" | "cardArt") {
    setUploading(slot);
    setErrors([]);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("slot", slot);
      const response = await fetch("/api/admin/items/upload", { method: "POST", body: form });
      const payload = (await response.json()) as { url?: string; key?: string; error?: string };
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
    const localErrors = validateCategoryCombo(draft);
    if (!draft.slug.trim()) localErrors.push("Slug is required.");
    if (!draft.name.trim()) localErrors.push("Name is required.");
    if (draft.durability < 0) localErrors.push("Durability cannot be negative.");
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
        body: JSON.stringify({ id: selectedId ?? undefined, item: draft }),
      });
      const payload = (await response.json()) as { item?: ItemDefinitionDTO; errors?: string[]; error?: string };
      if (!response.ok || !payload.item) {
        throw new Error(payload.errors?.join(" | ") ?? payload.error ?? "Save failed.");
      }
      const saved = payload.item;
      setItems((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)]);
      setSelectedId(saved.id);
      setDraft(inputFromDTO(saved));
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

  const typeOptions = allowedTypes(draft.category);
  const subcategoryOptions = allowedSubcategories(draft.category, draft.type);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
            Admin / Restricted
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
            Item Builder
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
            Define gear, perks and drop sources. Capacity is slot-based - there is no weight field.
          </p>
        </div>
        <button type="button" className="btn-secondary px-4 py-2" onClick={newItem}>
          + New item
        </button>
      </div>

      {errors.length ? (
        <div className="rounded-sm border border-rust/50 bg-rust/10 px-4 py-3 text-sm text-[#f0c4b4]">
          <p className="font-semibold">Fix these before saving:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {errors.map((error, index) => (
              <li key={`${error}-${index}`}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-sm border border-bronze/30 bg-bronze/10 px-4 py-2 text-sm text-[#e8dcc5]">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3 border-b border-line/60 pb-4">
            <label className="min-w-[220px] flex-1">
              <span className="label">Existing definitions</span>
              <select className="field" value={selectedId ?? ""} onChange={(e) => selectItem(e.target.value)}>
                <option value="">— Unsaved draft —</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.rarity} · {item.status}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <nav className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`rounded-sm border px-3 py-1.5 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.14em] transition-colors ${
                  section === item.id
                    ? "border-bronze/60 bg-bronze/15 text-[#f0d9a8]"
                    : "border-line/60 text-[#9c8f7c] hover:border-bronze/40 hover:text-[#e8dcc5]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-6 space-y-4">
            {section === "identity" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="label">Name</span>
                    <input className="field" value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
                  </label>
                  <label>
                    <span className="label">Slug</span>
                    <input className="field" value={draft.slug} onChange={(e) => patch({ slug: e.target.value })} placeholder="worn-double-bitted-axe" />
                  </label>
                </div>
                <label className="block">
                  <span className="label">Flavor text / tooltip description</span>
                  <textarea
                    className="field min-h-20 resize-y"
                    value={draft.flavorText ?? ""}
                    onChange={(e) => patch({ flavorText: e.target.value })}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label>
                    <span className="label">Category</span>
                    <select className="field" value={draft.category} onChange={(e) => changeCategory(e.target.value)}>
                      {ITEM_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="label">Type</span>
                    <select
                      className="field"
                      value={draft.type ?? ""}
                      disabled={!typeOptions.length}
                      onChange={(e) => {
                        const type = e.target.value;
                        patch({
                          type,
                          subcategory: draft.category === "off_hand" ? type : (allowedSubcategories(draft.category, type)[0] ?? null),
                        });
                      }}
                    >
                      {!typeOptions.length ? <option value="">Not applicable</option> : null}
                      {typeOptions.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="label">Subcategory</span>
                    <select
                      className="field"
                      value={draft.subcategory ?? ""}
                      disabled={!subcategoryOptions.length}
                      onChange={(e) => {
                        const subcategory = e.target.value;
                        patch({
                          subcategory,
                          type: draft.category === "off_hand" ? subcategory : draft.type,
                        });
                      }}
                    >
                      {!subcategoryOptions.length ? <option value="">Not applicable</option> : null}
                      {subcategoryOptions.map((option) => (
                        <option key={option} value={option}>
                          {option.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label>
                    <span className="label">Rarity</span>
                    <select className="field" value={draft.rarity} onChange={(e) => patch({ rarity: e.target.value })}>
                      {RARITIES.map((rarity) => (
                        <option key={rarity} value={rarity}>
                          {rarity}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="label">Required level</span>
                    <input className="field" type="number" min={1} value={draft.requiredLevel} onChange={(e) => patch({ requiredLevel: numberField(e.target.value, 1) })} />
                  </label>
                  <label>
                    <span className="label">Inventory slots</span>
                    <input className="field" type="number" min={1} value={draft.inventorySlots} onChange={(e) => patch({ inventorySlots: numberField(e.target.value, 1) })} />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-5">
                  <label>
                    <span className="label">Max stack</span>
                    <input className="field" type="number" min={1} value={draft.maxStackSize} onChange={(e) => patch({ maxStackSize: numberField(e.target.value, 1) })} />
                  </label>
                  <label>
                    <span className="label">Durability (0 = infinite)</span>
                    <input className="field" type="number" min={0} value={draft.durability} onChange={(e) => patch({ durability: numberField(e.target.value, 100) })} />
                  </label>
                  <label>
                    <span className="label">Currency</span>
                    <input className="field" maxLength={3} value={draft.currencyCode} onChange={(e) => patch({ currencyCode: e.target.value.toUpperCase() })} />
                  </label>
                  <label>
                    <span className="label">Buy price (minor)</span>
                    <input className="field" type="number" min={0} value={draft.buyPriceMinor} onChange={(e) => patch({ buyPriceMinor: numberField(e.target.value) })} />
                  </label>
                  <label>
                    <span className="label">Sell price (minor)</span>
                    <input className="field" type="number" min={0} value={draft.sellPriceMinor} onChange={(e) => patch({ sellPriceMinor: numberField(e.target.value) })} />
                  </label>
                </div>
                {comboErrors.length ? (
                  <p className="text-xs text-[#e0a08a]">{comboErrors.join(" ")}</p>
                ) : null}
              </>
            ) : null}

            {section === "stats" ? (
              <>
                {draft.category === "weapon" && draft.weaponStats ? (
                  <div className="grid gap-4 sm:grid-cols-3">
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
                        {DAMAGE_TYPES.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="label">Attacks / sec</span>
                      <input className="field" type="number" min={0} step="0.01" value={draft.weaponStats.attackSpeed} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, attackSpeed: numberField(e.target.value, 1) } })} />
                    </label>
                    <label>
                      <span className="label">Base crit %</span>
                      <input className="field" type="number" min={0} max={100} step="0.1" value={draft.weaponStats.critChance} onChange={(e) => patch({ weaponStats: { ...draft.weaponStats!, critChance: numberField(e.target.value) } })} />
                    </label>
                  </div>
                ) : null}

                {isArmorCategory(draft.category) && draft.armorStats ? (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label>
                      <span className="label">Armor</span>
                      <input className="field" type="number" min={0} value={draft.armorStats.armor} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, armor: numberField(e.target.value) } })} />
                    </label>
                    <label>
                      <span className="label">Movement multiplier</span>
                      <input className="field" type="number" min={0} step="0.01" value={draft.armorStats.movementSpeedMultiplier} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, movementSpeedMultiplier: numberField(e.target.value, 1) } })} />
                    </label>
                    <label>
                      <span className="label">Evasion %</span>
                      <input className="field" type="number" min={0} max={100} step="0.1" value={draft.armorStats.evasionChance} onChange={(e) => patch({ armorStats: { ...draft.armorStats!, evasionChance: numberField(e.target.value) } })} />
                    </label>
                  </div>
                ) : null}

                {draft.category === "off_hand" && draft.offHandStats ? (
                  <div className="grid gap-4 sm:grid-cols-4">
                    <label>
                      <span className="label">Armor</span>
                      <input className="field" type="number" min={0} value={draft.offHandStats.armor} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, armor: numberField(e.target.value) } })} />
                    </label>
                    <label>
                      <span className="label">Block %</span>
                      <input className="field" type="number" min={0} max={100} step="0.1" value={draft.offHandStats.blockChance} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, blockChance: numberField(e.target.value) } })} />
                    </label>
                    <label>
                      <span className="label">Block value</span>
                      <input className="field" type="number" min={0} value={draft.offHandStats.blockValue} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, blockValue: numberField(e.target.value) } })} />
                    </label>
                    <label>
                      <span className="label">Ward</span>
                      <input className="field" type="number" min={0} step="0.01" value={draft.offHandStats.ward} onChange={(e) => patch({ offHandStats: { ...draft.offHandStats!, ward: numberField(e.target.value) } })} />
                    </label>
                  </div>
                ) : null}

                {draft.category === "special_item" && draft.special ? (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label>
                      <span className="label">Duration (sec, 0 = expedition)</span>
                      <input className="field" type="number" min={0} value={draft.special.durationSec ?? 0} onChange={(e) => patch({ special: { ...draft.special!, durationSec: numberField(e.target.value) } })} />
                    </label>
                    <label className="flex items-end gap-2 pb-2">
                      <input type="checkbox" checked={draft.special.isConsumable} onChange={(e) => patch({ special: { ...draft.special!, isConsumable: e.target.checked } })} />
                      <span className="label mb-0">Consumable</span>
                    </label>
                    <label>
                      <span className="label">Target scope</span>
                      <select className="field" value={draft.special.targetScope} onChange={(e) => patch({ special: { ...draft.special!, targetScope: e.target.value } })}>
                        {TARGET_SCOPES.map((scope) => (
                          <option key={scope} value={scope}>{scope.replaceAll("_", " ")}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : null}

                {!["weapon", "off_hand", "special_item"].includes(draft.category) && !isArmorCategory(draft.category) ? (
                  <p className="text-sm text-[#8d7f6a]">No base stat section is required for this category.</p>
                ) : null}
              </>
            ) : null}

            {section === "modifiers" ? (
              <>
                {draft.modifiers.map((mod, index) => (
                  <div key={index} className="rounded-sm border border-line/60 bg-[#0d1118]/50 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">
                        Modifier {index + 1}
                      </p>
                      <button type="button" className="text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ modifiers: draft.modifiers.filter((_, i) => i !== index) })}>
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <label>
                        <span className="label">Stat key</span>
                        <input className="field" value={mod.statKey} onChange={(e) => updateModifier(index, { statKey: e.target.value })} placeholder="loot_find_pct" />
                      </label>
                      <label>
                        <span className="label">Value type</span>
                        <select className="field" value={mod.valueType} onChange={(e) => updateModifier(index, { valueType: e.target.value })}>
                          {VALUE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </label>
                      <label>
                        <span className="label">Value</span>
                        <input className="field" type="number" step="0.01" value={mod.value} onChange={(e) => updateModifier(index, { value: numberField(e.target.value) })} />
                      </label>
                      <label>
                        <span className="label">Scope</span>
                        <select className="field" value={mod.scope} onChange={(e) => updateModifier(index, { scope: e.target.value })}>
                          {MODIFIER_SCOPES.map((scope) => <option key={scope} value={scope}>{scope}</option>)}
                        </select>
                      </label>
                      <label className="sm:col-span-2">
                        <span className="label">Perk name</span>
                        <input className="field" value={mod.perkName ?? ""} onChange={(e) => updateModifier(index, { perkName: e.target.value })} />
                      </label>
                      <label className="sm:col-span-2">
                        <span className="label">Perk description</span>
                        <input className="field" value={mod.perkDescription ?? ""} onChange={(e) => updateModifier(index, { perkDescription: e.target.value })} />
                      </label>
                    </div>
                  </div>
                ))}
                <button type="button" className="btn-secondary px-4 py-2" onClick={() => patch({ modifiers: [...draft.modifiers, { ...emptyModifier }] })}>
                  + Add modifier
                </button>
              </>
            ) : null}

            {section === "sources" ? (
              <>
                {draft.lootSources.map((source, index) => (
                  <div key={index} className="rounded-sm border border-line/60 bg-[#0d1118]/50 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">
                        Loot source {index + 1}
                      </p>
                      <button type="button" className="text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ lootSources: draft.lootSources.filter((_, i) => i !== index) })}>
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label>
                        <span className="label">Source type</span>
                        <select className="field" value={source.sourceType} onChange={(e) => updateLoot(index, { sourceType: e.target.value })}>
                          {LOOT_SOURCE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </label>
                      <label>
                        <span className="label">Source id</span>
                        <input className="field" value={source.sourceId} onChange={(e) => updateLoot(index, { sourceId: e.target.value })} placeholder="blue_marked_boar" />
                      </label>
                      <label>
                        <span className="label">Drop chance (0-1)</span>
                        <input className="field" type="number" min={0} max={1} step="0.01" value={source.dropChance} onChange={(e) => updateLoot(index, { dropChance: numberField(e.target.value) })} />
                      </label>
                      <label>
                        <span className="label">Min qty</span>
                        <input className="field" type="number" min={0} value={source.minQty} onChange={(e) => updateLoot(index, { minQty: numberField(e.target.value) })} />
                      </label>
                      <label>
                        <span className="label">Max qty</span>
                        <input className="field" type="number" min={0} value={source.maxQty} onChange={(e) => updateLoot(index, { maxQty: numberField(e.target.value) })} />
                      </label>
                      <label>
                        <span className="label">Biome / location</span>
                        <input className="field" value={source.biomeOrLocationId ?? ""} onChange={(e) => updateLoot(index, { biomeOrLocationId: e.target.value })} />
                      </label>
                      <label className="sm:col-span-3">
                        <span className="label">Conditions JSON</span>
                        <input
                          className="field"
                          value={JSON.stringify(source.conditionsJson ?? {})}
                          onChange={(e) => {
                            try {
                              const parsed = JSON.parse(e.target.value) as Record<string, unknown>;
                              if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) updateLoot(index, { conditionsJson: parsed });
                            } catch {
                              // keep the last valid object while typing
                            }
                          }}
                          placeholder='{"minLevel":5}'
                        />
                      </label>
                    </div>
                  </div>
                ))}
                <button type="button" className="btn-secondary px-4 py-2" onClick={() => patch({ lootSources: [...draft.lootSources, { ...emptyLoot }] })}>
                  + Add loot source
                </button>
              </>
            ) : null}

            {section === "vendor" ? (
              <>
                {draft.vendorItems.map((entry, index) => (
                  <div key={index} className="rounded-sm border border-line/60 bg-[#0d1118]/50 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#a8895a]">
                        Vendor {index + 1} · {vendorName(entry.vendorId)}
                      </p>
                      <button type="button" className="text-xs text-[#c96a5a] hover:text-[#e88b78]" onClick={() => patch({ vendorItems: draft.vendorItems.filter((_, i) => i !== index) })}>
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label>
                        <span className="label">Vendor</span>
                        <select className="field" value={entry.vendorId} onChange={(e) => updateVendor(index, { vendorId: e.target.value })}>
                          <option value="">Select vendor</option>
                          {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
                        </select>
                      </label>
                      <label>
                        <span className="label">Stock chance (0-1)</span>
                        <input className="field" type="number" min={0} max={1} step="0.01" value={entry.stockChance} onChange={(e) => updateVendor(index, { stockChance: numberField(e.target.value, 1) })} />
                      </label>
                      <label>
                        <span className="label">Restock rule</span>
                        <input className="field" value={entry.restockRule} onChange={(e) => updateVendor(index, { restockRule: e.target.value })} />
                      </label>
                      <label>
                        <span className="label">Min qty</span>
                        <input className="field" type="number" min={0} value={entry.minQty} onChange={(e) => updateVendor(index, { minQty: numberField(e.target.value, 1) })} />
                      </label>
                      <label>
                        <span className="label">Max qty</span>
                        <input className="field" type="number" min={0} value={entry.maxQty} onChange={(e) => updateVendor(index, { maxQty: numberField(e.target.value, 1) })} />
                      </label>
                      <label>
                        <span className="label">Price override (minor)</span>
                        <input className="field" type="number" min={0} value={entry.priceOverrideMinor ?? ""} onChange={(e) => updateVendor(index, { priceOverrideMinor: e.target.value === "" ? null : numberField(e.target.value) })} />
                      </label>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-secondary px-4 py-2"
                  onClick={() =>
                    patch({
                      vendorItems: [
                        ...draft.vendorItems,
                        { vendorId: vendors[0]?.id ?? "", stockChance: 1, minQty: 1, maxQty: 1, restockRule: "daily" },
                      ],
                    })
                  }
                >
                  + Add vendor
                </button>
              </>
            ) : null}

            {section === "art" ? (
              <>
                {(["icon", "cardArt"] as const).map((slot) => (
                  <label
                    key={slot}
                    className="flex flex-col items-center justify-center rounded-sm border border-dashed border-line/70 bg-[#0d1118]/40 px-4 py-6 text-center transition-colors hover:border-bronze/50"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files[0];
                      if (file) void upload(file, slot);
                    }}
                  >
                    <span className="label">
                      {slot === "icon" ? "Item icon (PNG/WebP, transparent)" : "Card art (PNG/WebP)"}
                    </span>
                    {slot === "icon" && draft.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={draft.iconUrl} alt="Icon preview" className="mb-3 h-20 w-20 object-contain" />
                    ) : null}
                    {slot === "cardArt" && draft.cardArtUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={draft.cardArtUrl} alt="Card art preview" className="mb-3 max-h-24 object-contain" />
                    ) : null}
                    <input
                      type="file"
                      accept="image/png,image/webp"
                      className="text-xs text-[#a89b88] file:mr-3 file:rounded-sm file:border file:border-line file:bg-[#151b24] file:px-3 file:py-1.5 file:text-[#e8dcc5]"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void upload(file, slot);
                      }}
                    />
                    <span className="mt-2 text-[10px] text-[#7f7668]">
                      {uploading === slot ? "Uploading..." : "Drag a file here or choose one. Max 2 MB, 128-2048px."}
                    </span>
                    <input
                      className="field mt-3"
                      value={(slot === "icon" ? draft.iconUrl : draft.cardArtUrl) ?? ""}
                      onChange={(e) => patch(slot === "icon" ? { iconUrl: e.target.value } : { cardArtUrl: e.target.value })}
                      placeholder="Or paste an asset URL"
                    />
                  </label>
                ))}
              </>
            ) : null}

            {section === "publish" ? (
              <>
                <label>
                  <span className="label">Status</span>
                  <select className="field" value={draft.status} onChange={(e) => patch({ status: e.target.value })}>
                    {ITEM_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <div className="rounded-sm border border-line/60 bg-[#0d1118]/50 p-4 text-xs leading-relaxed text-[#a89b88]">
                  Every save is written through the admin-guarded API, wrapped in a transaction, and recorded in
                  <code className="mx-1 text-[#e8dcc5]">audit_logs</code>
                  with before/after JSON snapshots and the acting admin id. Only admins can write item tables.
                </div>
                <button type="button" className="btn-primary px-6" disabled={saving} onClick={() => void save()}>
                  {saving ? "Saving..." : selectedId ? "Save changes" : "Create item"}
                </button>
              </>
            ) : null}
          </div>

          {section !== "publish" ? (
            <div className="mt-8 flex justify-end border-t border-line/60 pt-4">
              <button type="button" className="btn-primary px-6" disabled={saving} onClick={() => void save()}>
                {saving ? "Saving..." : selectedId ? "Save changes" : "Create item"}
              </button>
            </div>
          ) : null}
        </Panel>

        <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <div>
            <p className="mb-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
              Live hover card · {preview.tier}
            </p>
            <ItemHoverCard name={draft.name} iconUrl={draft.iconUrl} tooltip={preview} />
            {draft.cardArtUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.cardArtUrl} alt="Card art" className="mt-3 w-full rounded-sm border border-line/70 object-contain" />
            ) : null}
          </div>
          <Panel className="p-4 text-xs leading-relaxed text-[#8d7f6a]">
            The preview uses the same tooltip mapper as the in-game hover card. Changing rarity immediately
            switches the frame tier: basic/common, iron, copper, silver, gold or diamond.
          </Panel>
        </div>
      </div>
    </div>
  );
}
