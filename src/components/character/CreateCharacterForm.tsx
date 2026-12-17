"use client";

import { useActionState, useState } from "react";
import type { CreateCharacterActionState } from "@/app/actions/character";
import { SelectField } from "@/components/ui/SelectField";
import {
  getAppearanceFields,
  getDefaultAppearance,
  type AppearanceFieldName,
  type AppearanceValues,
} from "@/lib/appearance";
import { RACES, type RaceKey } from "@/lib/races";

const initialState: CreateCharacterActionState = { error: null };

export function CreateCharacterForm({
  action,
}: {
  action: (state: CreateCharacterActionState, formData: FormData) => Promise<CreateCharacterActionState>;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [race, setRace] = useState<RaceKey>("VALKOR");
  const [appearance, setAppearance] = useState<AppearanceValues>(() => getDefaultAppearance("VALKOR"));
  const fields = getAppearanceFields(race);

  const chooseRace = (nextRace: RaceKey) => {
    setRace(nextRace);
    setAppearance(getDefaultAppearance(nextRace));
  };

  const setField = (name: AppearanceFieldName, value: string) => {
    setAppearance((current) => ({ ...current, [name]: value }));
  };

  const faceFields = fields.filter((field) =>
    ["headShape", "eyeColor", "hairStyle", "facialHair"].includes(field.name),
  );
  const markFields = fields.filter((field) =>
    ["skinTone", "runePattern", "runeColor", "boneGrowths", "scars"].includes(field.name),
  );

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="race" value={race} />

      {state.error ? (
        <p className="rounded-lg border border-rust/60 bg-rust/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}

      <section className="space-y-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-bronze">Step 1</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-100">Choose your race</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {RACES.map((option) => {
            const selected = option.key === race;
            const accent = option.key === "VALKOR" ? "border-valkor/70" : "border-morvath/70";
            const glow = option.key === "VALKOR" ? "bg-valkor/10" : "bg-morvath/10";

            return (
              <button
                key={option.key}
                type="button"
                onClick={() => chooseRace(option.key)}
                className={`rounded-xl border p-5 text-left transition-all ${
                  selected ? `${accent} ${glow} shadow-lg` : "border-line bg-ink/40 hover:border-bronze/50"
                }`}
              >
                <span className="mb-3 block text-[10px] uppercase tracking-[0.2em] text-slate-500">
                  {option.key}
                </span>
                <span className="block text-lg font-semibold text-slate-100">{option.name}</span>
                <span className="mt-2 block text-sm text-slate-300">{option.tagline}</span>
                <span className="mt-3 block text-xs leading-relaxed text-slate-400">
                  {option.description}
                </span>
                <span className="mt-3 block text-xs italic text-slate-500">“{option.worldview}”</span>
                {selected ? (
                  <span className="mt-4 inline-block text-xs font-semibold uppercase tracking-wider text-bronze">
                    Selected
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-bronze">Step 2</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-100">Face and head</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {faceFields.map((field) => (
            <SelectField
              key={field.name}
              label={field.label}
              name={field.name}
              value={appearance[field.name]}
              options={field.options}
              onChange={(value) => setField(field.name, value)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-bronze">Step 3</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-100">Marks and traces</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {markFields.map((field) => (
            <SelectField
              key={field.name}
              label={field.label}
              name={field.name}
              value={appearance[field.name]}
              options={field.options}
              onChange={(value) => setField(field.name, value)}
            />
          ))}
        </div>
        <p className="rounded-lg border border-dashed border-line bg-ink/30 px-4 py-3 text-xs text-slate-500">
          Visual preview placeholder. These curated values will drive the portrait once visual assets are added.
        </p>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-bronze">Step 4</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-100">Name and save</h2>
        </div>
        <label className="block">
          <span className="label">Character name</span>
          <input
            className="field"
            name="name"
            placeholder="enter a name"
            minLength={2}
            maxLength={24}
            required
          />
        </label>
      </section>

      <button className="btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Creating..." : "Create character"}
      </button>
    </form>
  );
}
