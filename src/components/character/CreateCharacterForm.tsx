"use client";

import { useActionState, useState } from "react";
import type { CreateCharacterActionState } from "@/app/actions/character";
import { CharacterPreview } from "@/components/character/CharacterPreview";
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
  const [name, setName] = useState("");
  const [appearance, setAppearance] = useState<AppearanceValues>(() => getDefaultAppearance("VALKOR"));
  const fields = getAppearanceFields(race);

  const chooseRace = (nextRace: RaceKey) => {
    setRace(nextRace);
    setAppearance(getDefaultAppearance(nextRace));
  };

  const setField = (fieldName: AppearanceFieldName, value: string) => {
    setAppearance((current) => ({ ...current, [fieldName]: value }));
  };

  const faceFields = fields.filter((field) =>
    ["headShape", "eyeColor", "hairStyle", "facialHair"].includes(field.name),
  );
  const markFields = fields.filter((field) =>
    ["skinTone", "runePattern", "runeColor", "boneGrowths", "scars"].includes(field.name),
  );

  return (
    <form action={formAction} className="space-y-7">
      <input type="hidden" name="race" value={race} />

      {state.error ? (
        <p className="rounded-sm border border-rust/60 bg-rust/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="self-start lg:sticky lg:top-6">
          <CharacterPreview race={race} appearance={appearance} name={name} />
        </div>

        <div className="space-y-8">
          <section className="space-y-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
                I · Bloodline
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f0e6d2]">
                Choose your bloodline
              </h2>
              <p className="mt-2 text-sm text-[#b8ab96]">
                The old schism still bleeds. Each side carries the same ruin in a different way.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {RACES.map((option) => {
                const selected = option.key === race;
                const accent =
                  option.key === "VALKOR"
                    ? "border-valkor/70 shadow-[0_0_0_1px_rgba(106,168,216,0.15)]"
                    : "border-morvath/70 shadow-[0_0_0_1px_rgba(143,107,181,0.15)]";
                const glow = option.key === "VALKOR" ? "bg-valkor/8" : "bg-morvath/8";

                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => chooseRace(option.key)}
                    className={`rounded-sm border p-5 text-left transition-all ${
                      selected
                        ? `${accent} ${glow}`
                        : "border-line bg-[#0d1118]/45 hover:border-bronze/45 hover:bg-[#121821]/70"
                    }`}
                  >
                    <span className="mb-3 block font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#8d7f6a]">
                      {option.key}
                    </span>
                    <span className="block font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f3e9d5]">
                      {option.name}
                    </span>
                    <span className="mt-2 block font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.16em] text-[#c9b896]">
                      {option.tagline}
                    </span>
                    <span className="mt-4 block text-sm leading-relaxed text-[#b8ab96]">
                      {option.description}
                    </span>
                    <span className="mt-4 block text-sm italic leading-relaxed text-[#9f9282]">
                      “{option.worldview}”
                    </span>
                    {selected ? (
                      <span className="mt-5 inline-block font-[family-name:var(--font-display)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d6b07a]">
                        Chosen
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="h-px bg-gradient-to-r from-transparent via-[#8a6a3f]/45 to-transparent" />

          <section className="space-y-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
                II · Visage
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f0e6d2]">
                Shape the face
              </h2>
              <p className="mt-1 text-xs text-[#8d7f6a]">Use the arrows or the dropdown to step through each mark.</p>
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

          <section className="space-y-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
                III · Marks
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f0e6d2]">
                Marks of flesh and rune
              </h2>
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
            <p className="rounded-sm border border-dashed border-line/80 bg-[#0d1118]/45 px-4 py-3 text-sm leading-relaxed text-[#9f9282]">
              A true portrait will be forged later. For now, these choices bind the form your soul will wear.
            </p>
          </section>

          <div className="h-px bg-gradient-to-r from-transparent via-[#8a6a3f]/45 to-transparent" />

          <section className="space-y-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
                IV · Name
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f0e6d2]">
                Speak the name
              </h2>
            </div>
            <label className="block max-w-md">
              <span className="label">Character name</span>
              <input
                className="field"
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="a name to carry through ruin"
                minLength={2}
                maxLength={24}
                required
              />
            </label>
          </section>

          <button className="btn-primary w-full sm:w-auto sm:min-w-[260px]" type="submit" disabled={pending}>
            {pending ? "Binding..." : "Begin the Chronicle"}
          </button>
        </div>
      </div>
    </form>
  );
}
