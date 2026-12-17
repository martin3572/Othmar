export const RACES = [
  {
    key: "VALKOR",
    name: "Valkor",
    tagline: "Discipline, runes, sealed relics.",
    description:
      "Humanoid guardians of order. After the Century of Silence they withdrew into guarded citadels, believing that sealing the past protects the world from another catastrophe.",
    worldview: "Some doors should stay sealed.",
  },
  {
    key: "MORVATH",
    name: "Morvath",
    tagline: "Truth, adaptation, relics in use.",
    description:
      "Darker, chaotic kin from the ruins. They believe the world was robbed of its past and its power, and that answers must be dug from the ashes and the depths.",
    worldview: "What was stolen must be taken back.",
  },
] as const;

export type RaceKey = (typeof RACES)[number]["key"];

export function isRaceKey(value: string): value is RaceKey {
  return RACES.some((race) => race.key === value);
}

export function getRace(key: string) {
  return RACES.find((race) => race.key === key) ?? RACES[0];
}
