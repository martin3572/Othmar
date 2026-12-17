import { isRaceKey, type RaceKey } from "@/lib/races";

export type AppearanceOption = {
  key: string;
  label: string;
};

export type AppearanceFieldName =
  | "headShape"
  | "eyeColor"
  | "hairStyle"
  | "facialHair"
  | "skinTone"
  | "runePattern"
  | "runeColor"
  | "boneGrowths"
  | "scars";

export type AppearanceValues = Record<AppearanceFieldName, string>;

export type AppearanceField = {
  name: AppearanceFieldName;
  label: string;
  options: AppearanceOption[];
};

const HEAD_SHAPES: AppearanceOption[] = [
  { key: "balanced", label: "Balanced" },
  { key: "angular", label: "Angular" },
  { key: "broad", label: "Broad" },
  { key: "narrow", label: "Narrow" },
];

const HAIR_STYLES: AppearanceOption[] = [
  { key: "close-cropped", label: "Close-cropped" },
  { key: "braided", label: "Braided" },
  { key: "long", label: "Long" },
  { key: "wild", label: "Wild" },
  { key: "none", label: "Bare" },
];

const FACIAL_HAIR: AppearanceOption[] = [
  { key: "none", label: "Clean / none" },
  { key: "short-beard", label: "Short beard" },
  { key: "full-beard", label: "Full beard" },
  { key: "braided-beard", label: "Braided beard" },
];

const BONE_GROWTHS: AppearanceOption[] = [
  { key: "none", label: "Clean / none" },
  { key: "brow-spurs", label: "Brow spurs" },
  { key: "cheek-spurs", label: "Cheek spurs" },
  { key: "spine-crest", label: "Spine crest" },
];

const SCARS: AppearanceOption[] = [
  { key: "none", label: "Clean / none" },
  { key: "single-scar", label: "Single scar" },
  { key: "battle-scars", label: "Battle scars" },
  { key: "ritual-scars", label: "Ritual scars" },
];

const RACE_PALETTES = {
  VALKOR: {
    eyeColors: [
      { key: "ice-blue", label: "Ice blue" },
      { key: "steel-grey", label: "Steel grey" },
      { key: "muted-gold", label: "Muted gold" },
    ],
    skinTones: [
      { key: "pale-ash", label: "Pale ash" },
      { key: "stone-grey", label: "Stone grey" },
      { key: "cold-ivory", label: "Cold ivory" },
    ],
    runePatterns: [
      { key: "sealed-band", label: "Sealed band" },
      { key: "rune-lattice", label: "Rune lattice" },
      { key: "ward-mark", label: "Ward mark" },
    ],
    runeColors: [
      { key: "ice-blue", label: "Ice blue" },
      { key: "steel", label: "Steel" },
      { key: "muted-gold", label: "Muted gold" },
    ],
  },
  MORVATH: {
    eyeColors: [
      { key: "ember", label: "Ember" },
      { key: "violet", label: "Violet" },
      { key: "toxic-green", label: "Toxic green" },
      { key: "crimson", label: "Crimson" },
    ],
    skinTones: [
      { key: "ash-grey", label: "Ash grey" },
      { key: "coal", label: "Coal" },
      { key: "charred", label: "Charred" },
    ],
    runePatterns: [
      { key: "fracture-veins", label: "Fracture veins" },
      { key: "root-vein", label: "Root vein" },
      { key: "torn-sigil", label: "Torn sigil" },
    ],
    runeColors: [
      { key: "carmine", label: "Carmine" },
      { key: "violet", label: "Violet" },
      { key: "ember-orange", label: "Ember orange" },
      { key: "toxic-green", label: "Toxic green" },
    ],
  },
} satisfies Record<RaceKey, Record<string, AppearanceOption[]>>;

const DEFAULT_APPEARANCE: Record<RaceKey, AppearanceValues> = {
  VALKOR: {
    headShape: "balanced",
    eyeColor: "ice-blue",
    hairStyle: "close-cropped",
    facialHair: "none",
    skinTone: "stone-grey",
    runePattern: "sealed-band",
    runeColor: "ice-blue",
    boneGrowths: "none",
    scars: "none",
  },
  MORVATH: {
    headShape: "angular",
    eyeColor: "ember",
    hairStyle: "wild",
    facialHair: "none",
    skinTone: "ash-grey",
    runePattern: "fracture-veins",
    runeColor: "carmine",
    boneGrowths: "brow-spurs",
    scars: "single-scar",
  },
};

function normalizeRace(race: string): RaceKey {
  return isRaceKey(race) ? race : "VALKOR";
}

export function getAppearanceFields(race: string): AppearanceField[] {
  const palette = RACE_PALETTES[normalizeRace(race)];

  return [
    { name: "headShape", label: "Head shape", options: HEAD_SHAPES },
    { name: "eyeColor", label: "Eye colour", options: palette.eyeColors },
    { name: "hairStyle", label: "Hair", options: HAIR_STYLES },
    { name: "facialHair", label: "Facial hair", options: FACIAL_HAIR },
    { name: "skinTone", label: "Skin tone", options: palette.skinTones },
    { name: "runePattern", label: "Rune pattern", options: palette.runePatterns },
    { name: "runeColor", label: "Rune glow", options: palette.runeColors },
    { name: "boneGrowths", label: "Bone growths", options: BONE_GROWTHS },
    { name: "scars", label: "Scars", options: SCARS },
  ];
}

export function getDefaultAppearance(race: string): AppearanceValues {
  return { ...DEFAULT_APPEARANCE[normalizeRace(race)] };
}

export function validateAppearance(formData: FormData, race: string): string | null {
  for (const field of getAppearanceFields(race)) {
    const value = String(formData.get(field.name) ?? "");
    if (!field.options.some((option) => option.key === value)) {
      return `Invalid ${field.label.toLowerCase()}.`;
    }
  }
  return null;
}

export function readAppearance(formData: FormData, race: string): AppearanceValues {
  const values = getDefaultAppearance(race);
  for (const field of getAppearanceFields(race)) {
    values[field.name] = String(formData.get(field.name) ?? values[field.name]);
  }
  return values;
}

export function getAppearanceSummary(race: string, values: AppearanceValues) {
  return getAppearanceFields(race).map((field) => {
    const match = field.options.find((option) => option.key === values[field.name]);
    return { label: field.label, value: match?.label ?? values[field.name] };
  });
}
