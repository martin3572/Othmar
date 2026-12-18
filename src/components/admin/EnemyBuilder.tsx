"use client";

import Image from "next/image";
import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import {
  ENEMY_IMAGES,
  ENEMY_KINDS,
  ENEMY_LOCATIONS,
  ENEMY_WEAPON_IMAGES,
  emptyEnemyInput,
  enemyInputFromDTO,
  type EnemyCreatureDTO,
  type EnemyCreatureInput,
} from "@/lib/enemy-contracts";

export function EnemyBuilder({ initialEnemies }: { initialEnemies: EnemyCreatureDTO[] }) {
  const [enemies, setEnemies] = useState(initialEnemies);
  const [selectedId, setSelectedId] = useState<string | null>(initialEnemies[0]?.id ?? null);
  const [draft, setDraft] = useState<EnemyCreatureInput>(() =>
    initialEnemies[0] ? enemyInputFromDTO(initialEnemies[0]) : emptyEnemyInput(),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function patch(partial: Partial<EnemyCreatureInput>) {
    setDraft((previous) => ({ ...previous, ...partial }));
    setErrors([]);
    setNotice(null);
  }

  function numberField(value: string, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function newEnemy() {
    setSelectedId(null);
    setDraft(emptyEnemyInput());
    setErrors([]);
    setNotice(null);
  }

  function selectEnemy(id: string) {
    const enemy = enemies.find((candidate) => candidate.id === id);
    if (!enemy) return;
    setSelectedId(id);
    setDraft(enemyInputFromDTO(enemy));
    setErrors([]);
    setNotice(null);
  }

  async function save() {
    setSaving(true);
    setErrors([]);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/enemies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedId ?? undefined, enemy: draft }),
      });
      const payload = (await response.json()) as {
        enemy?: EnemyCreatureDTO;
        errors?: string[];
        error?: string;
      };
      if (!response.ok || !payload.enemy) {
        throw new Error(payload.errors?.join(" | ") ?? payload.error ?? "Save failed.");
      }

      const saved = payload.enemy;
      setEnemies((previous) => [saved, ...previous.filter((enemy) => enemy.id !== saved.id)]);
      setSelectedId(saved.id);
      setDraft(enemyInputFromDTO(saved));
      setNotice(`Saved ${saved.name} for ${ENEMY_LOCATIONS.find((location) => location.id === saved.locationId)?.name ?? saved.locationId}.`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Save failed."]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
            Admin / Restricted
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
            Enemy Builder
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
            Define creatures that can be drawn into expeditions by location and level.
          </p>
        </div>
        <button type="button" className="btn-secondary px-4 py-2" onClick={newEnemy}>
          + New enemy
        </button>
      </header>

      {errors.length ? (
        <div role="alert" className="rounded-sm border border-rust/50 bg-rust/10 px-4 py-3 text-sm text-[#f0c4b4]">
          <p className="font-semibold">Fix these before saving:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {errors.map((error, index) => <li key={`${error}-${index}`}>{error}</li>)}
          </ul>
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-sm border border-bronze/30 bg-bronze/10 px-4 py-2 text-sm text-[#e8dcc5]">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="p-5 sm:p-6">
          <label className="block border-b border-line/60 pb-4">
            <span className="label">Existing enemies</span>
            <select className="field" value={selectedId ?? ""} onChange={(event) => selectEnemy(event.target.value)}>
              <option value="">— Unsaved draft —</option>
              {enemies.map((enemy) => (
                <option key={enemy.id} value={enemy.id}>
                  {enemy.name} · {enemy.locationId} · levels {enemy.minLevel}-{enemy.maxLevel}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Name</span>
              <input className="field" value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
            </label>
            <label>
              <span className="label">Slug</span>
              <input className="field" value={draft.slug} onChange={(event) => patch({ slug: event.target.value })} placeholder="vesperfall-wolf" />
            </label>
            <label>
              <span className="label">Location</span>
              <select
                className="field"
                value={draft.locationId}
                onChange={(event) => patch({ locationId: event.target.value as EnemyCreatureInput["locationId"] })}
              >
                {ENEMY_LOCATIONS.map((location) => (
                  <option key={location.id} value={location.id}>{location.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Image</span>
              <select
                className="field"
                value={draft.imagePath}
                onChange={(event) => patch({ imagePath: event.target.value })}
              >
                {ENEMY_IMAGES.map((image) => (
                  <option key={image.path} value={image.path}>{image.label}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Creature type</span>
              <select
                className="field"
                value={draft.kind}
                onChange={(event) => {
                  const kind = event.target.value as EnemyCreatureInput["kind"];
                  patch({
                    kind,
                    weaponImagePath: kind === "humanoid"
                      ? draft.weaponImagePath ?? ENEMY_WEAPON_IMAGES[0].path
                      : null,
                  });
                }}
              >
                {ENEMY_KINDS.map((kind) => (
                  <option key={kind} value={kind}>{kind === "beast" ? "Beast" : "Humanoid"}</option>
                ))}
              </select>
            </label>
            {draft.kind === "humanoid" ? (
              <label>
                <span className="label">Equipped weapon</span>
                <select
                  className="field"
                  value={draft.weaponImagePath ?? ""}
                  onChange={(event) => patch({ weaponImagePath: event.target.value || null })}
                >
                  <option value="">Select a weapon</option>
                  {ENEMY_WEAPON_IMAGES.map((weapon) => (
                    <option key={weapon.path} value={weapon.path}>{weapon.label}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="sm:col-span-2">
              <span className="label">Description</span>
              <textarea
                className="field min-h-20 resize-y"
                value={draft.description}
                onChange={(event) => patch({ description: event.target.value })}
              />
            </label>
          </div>

          <div className="mt-6 border-t border-line/60 pt-5">
            <p className="label">Level range and combat stats</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <NumberField label="Minimum level" value={draft.minLevel} min={1} onChange={(value) => patch({ minLevel: value })} />
              <NumberField label="Maximum level" value={draft.maxLevel} min={1} onChange={(value) => patch({ maxLevel: value })} />
              <NumberField label="HP" value={draft.hp} min={1} onChange={(value) => patch({ hp: value })} />
              <NumberField label="Armor" value={draft.armor} min={0} onChange={(value) => patch({ armor: value })} />
              <NumberField label="Damage min" value={draft.damageMin} min={0} onChange={(value) => patch({ damageMin: value })} />
              <NumberField label="Damage max" value={draft.damageMax} min={0} onChange={(value) => patch({ damageMax: value })} />
              <NumberField label="Crit chance %" value={draft.critChance} min={0} max={100} step="0.1" onChange={(value) => patch({ critChance: value })} />
              <NumberField label="Evade chance %" value={draft.evadeChance} min={0} max={100} step="0.1" onChange={(value) => patch({ evadeChance: value })} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line/60 pt-5">
            <label className="flex items-center gap-2 text-sm text-[#c2b6a1]">
              <input type="checkbox" checked={draft.isActive} onChange={(event) => patch({ isActive: event.target.checked })} />
              Available for expeditions
            </label>
            <button type="button" className="btn-primary px-5 py-2.5" disabled={saving} onClick={() => void save()}>
              {saving ? "Saving…" : selectedId ? "Save enemy" : "Create enemy"}
            </button>
          </div>
        </Panel>

        <Panel className="p-5">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.2em] text-[#c0a26c]">
            Creature Preview
          </p>
          <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-sm border border-line/70 bg-black/40">
            <Image src={draft.imagePath} alt={draft.name || "Enemy preview"} fill sizes="340px" className="object-cover" />
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-display)] text-xl text-[#f3e9d5]">
            {draft.name || "Unnamed creature"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#b8ab96]">{draft.description || "No description yet."}</p>
          <p className="mt-4 text-xs leading-6 text-[#c2b6a1]">
            {draft.locationId} · {draft.kind} · Levels {draft.minLevel}-{draft.maxLevel}
            <br />
            {draft.hp} HP · {draft.damageMin}-{draft.damageMax} damage · {draft.armor} armor
            <br />
            {draft.critChance}% crit · {draft.evadeChance}% evade
          </p>
        </Panel>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max?: number;
  step?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label>
      <span className="label">{label}</span>
      <input
        className="field"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
