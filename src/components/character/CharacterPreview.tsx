"use client";

import type { ReactNode } from "react";
import { getAppearanceFields, type AppearanceValues } from "@/lib/appearance";
import { getRace, type RaceKey } from "@/lib/races";

const SKIN_COLORS: Record<string, string> = {
  "pale-ash": "#c7c8c2",
  "stone-grey": "#8f9798",
  "cold-ivory": "#d8d2c4",
  "ash-grey": "#918e88",
  coal: "#5c5d5d",
  charred: "#413e3d",
};

const EYE_COLORS: Record<string, string> = {
  "ice-blue": "#9dd8ff",
  "steel-grey": "#bdc6cf",
  "muted-gold": "#e2bd74",
  ember: "#ff8a3d",
  violet: "#b98cff",
  "toxic-green": "#9ee063",
  crimson: "#ff6060",
};

const RUNE_COLORS: Record<string, string> = {
  "ice-blue": "#82caff",
  steel: "#c2cbd5",
  "muted-gold": "#e2bd74",
  carmine: "#e46473",
  violet: "#ad82ff",
  "ember-orange": "#ff9a4a",
  "toxic-green": "#91e364",
};

function pick(map: Record<string, string>, key: string, fallback: string) {
  return map[key] ?? fallback;
}

function headPath(shape: string) {
  switch (shape) {
    case "angular":
      return "M160 102 L205 118 L224 158 L212 215 L160 260 L108 215 L96 158 L115 118 Z";
    case "broad":
      return "M160 105 C216 105 238 137 238 177 C238 225 207 258 160 264 C113 258 82 225 82 177 C82 137 104 105 160 105 Z";
    case "narrow":
      return "M160 105 C196 105 214 137 214 177 C214 222 191 250 160 256 C129 250 106 222 106 177 C106 137 124 105 160 105 Z";
    default:
      return "M160 105 C205 105 224 135 224 174 C224 220 198 253 160 260 C122 253 96 220 96 174 C96 135 115 105 160 105 Z";
  }
}

function renderHair(style: string, color: string, highlight: string): ReactNode {
  switch (style) {
    case "none":
      return null;
    case "braided":
      return (
        <g>
          <path d="M101 159 C105 116 128 96 160 96 C192 96 215 116 219 159 C205 138 188 130 160 130 C132 130 115 138 101 159 Z" fill={color} />
          <path d="M105 151 C94 180 96 211 104 235" stroke={color} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M215 151 C226 180 224 211 216 235" stroke={color} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M104 164 L110 168 L104 172 L110 176 L104 180 M216 164 L210 168 L216 172 L210 176 L216 180" stroke={highlight} strokeWidth="1" fill="none" opacity="0.55" />
        </g>
      );
    case "long":
      return (
        <g>
          <path d="M99 158 C103 114 128 94 160 94 C192 94 217 114 221 158 C207 135 188 128 160 128 C132 128 113 135 99 158 Z" fill={color} />
          <path d="M101 145 C88 184 91 232 103 268 C112 240 111 196 118 165 Z" fill={color} />
          <path d="M219 145 C232 184 229 232 217 268 C208 240 209 196 202 165 Z" fill={color} />
        </g>
      );
    case "wild":
      return (
        <g>
          <path d="M96 158 L82 126 L104 132 L98 106 L126 120 L130 92 L151 114 L166 86 L182 114 L204 96 L204 124 L229 116 L216 148 C205 130 185 122 160 124 C135 122 111 134 96 158 Z" fill={color} />
          <path d="M119 128 L130 105 M150 121 L163 99 M189 121 L201 105" stroke={highlight} strokeWidth="1.5" opacity="0.45" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M101 157 C106 117 129 98 160 98 C191 98 214 117 219 157 C206 137 188 129 160 129 C132 129 114 137 101 157 Z" fill={color} />
          <path d="M113 139 C129 124 145 120 160 120 C177 120 192 125 207 139" stroke={highlight} strokeWidth="1" fill="none" opacity="0.4" />
        </g>
      );
  }
}

function renderFacialHair(style: string, color: string): ReactNode {
  switch (style) {
    case "short-beard":
      return <path d="M129 224 C142 238 178 238 191 224 C187 246 175 254 160 255 C145 254 133 246 129 224 Z" fill={color} opacity="0.85" />;
    case "full-beard":
      return (
        <g>
          <path d="M119 202 C124 244 141 267 160 273 C179 267 196 244 201 202 C190 224 177 231 160 231 C143 231 130 224 119 202 Z" fill={color} opacity="0.9" />
          <path d="M145 235 L160 248 L175 235" stroke="#2a2523" strokeWidth="2" fill="none" opacity="0.7" />
        </g>
      );
    case "braided-beard":
      return (
        <g>
          <path d="M119 202 C124 244 141 267 160 273 C179 267 196 244 201 202 C190 224 177 231 160 231 C143 231 130 224 119 202 Z" fill={color} opacity="0.9" />
          <path d="M143 232 L137 258 M160 236 L160 268 M177 232 L183 258" stroke="#3b3330" strokeWidth="4" strokeLinecap="round" />
          <path d="M137 239 L143 243 L137 247 L143 251 M160 243 L166 247 L160 251 L166 255 M183 239 L177 243 L183 247 L177 251" stroke="#6c6058" strokeWidth="1" fill="none" opacity="0.7" />
        </g>
      );
    default:
      return null;
  }
}

function renderBoneGrowths(style: string, color: string): ReactNode {
  switch (style) {
    case "brow-spurs":
      return (
        <g fill={color}>
          <path d="M122 160 L111 143 L137 154 Z" />
          <path d="M198 160 L209 143 L183 154 Z" />
        </g>
      );
    case "cheek-spurs":
      return (
        <g fill={color}>
          <path d="M102 198 L86 205 L106 214 Z" />
          <path d="M218 198 L234 205 L214 214 Z" />
        </g>
      );
    case "spine-crest":
      return (
        <g fill={color}>
          <path d="M160 279 L149 304 L160 299 L171 304 Z" />
          <path d="M160 300 L151 320 L160 316 L169 320 Z" opacity="0.8" />
        </g>
      );
    default:
      return null;
  }
}

function renderScars(style: string): ReactNode {
  const stroke = "#5b3a34";
  switch (style) {
    case "single-scar":
      return <path d="M190 184 L199 216" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />;
    case "battle-scars":
      return (
        <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round">
          <path d="M188 180 L199 214" />
          <path d="M126 190 L118 216" />
          <path d="M140 236 L176 241" opacity="0.8" />
        </g>
      );
    case "ritual-scars":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round">
          <path d="M187 178 L197 210" />
          <path d="M181 186 L202 185" />
          <path d="M183 198 L199 201" />
          <path d="M128 206 L118 220 L132 225" />
        </g>
      );
    default:
      return null;
  }
}

function renderRunes(pattern: string, color: string, filterId = "runeGlow"): ReactNode {
  const common = { stroke: color, strokeWidth: 2.2, strokeLinecap: "round" as const, fill: "none", filter: `url(#${filterId})` };
  switch (pattern) {
    case "rune-lattice":
      return (
        <g {...common}>
          <path d="M126 153 L194 153 M130 166 L190 166 M140 148 L140 170 M160 148 L160 170 M180 148 L180 170" />
          <path d="M116 226 L204 226 M126 219 L126 233 M194 219 L194 233" />
        </g>
      );
    case "ward-mark":
      return (
        <g {...common}>
          <path d="M184 185 L199 178 L204 195 L190 205 L184 185 Z" />
          <path d="M190 188 L198 197 M198 188 L190 197" />
        </g>
      );
    case "fracture-veins":
      return (
        <g {...common}>
          <path d="M117 192 L133 188 L146 202 L162 198 L177 212" />
          <path d="M133 188 L128 174 M146 202 L143 218 M177 212 L188 205" />
          <path d="M203 176 L191 190 L199 202" />
        </g>
      );
    case "root-vein":
      return (
        <g {...common}>
          <path d="M160 132 C151 163 168 188 156 222 C150 240 157 256 160 268" />
          <path d="M158 168 L140 178 M166 195 L184 204 M155 226 L138 238" />
        </g>
      );
    case "torn-sigil":
      return (
        <g {...common}>
          <path d="M181 180 L204 186 L194 200 L207 209 L187 211 L181 180 Z" />
          <path d="M188 190 L199 203 M199 190 L188 202" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <path d="M112 164 L208 164" />
          <path d="M126 158 L126 170 M144 158 L144 170 M176 158 L176 170 M194 158 L194 170" />
          <path d="M133 247 L187 247" opacity="0.7" />
        </g>
      );
  }
}

export function CharacterPreview({
  race,
  appearance,
  name,
}: {
  race: RaceKey;
  appearance: AppearanceValues;
  name: string;
}) {
  const raceData = getRace(race);
  const frame = race === "VALKOR" ? "#6aa8d8" : "#a06ec4";
  const fields = getAppearanceFields(race);
  const labelFor = (fieldName: keyof AppearanceValues) => {
    const field = fields.find((item) => item.name === fieldName);
    const option = field?.options.find((item) => item.key === appearance[fieldName]);
    return option?.label ?? appearance[fieldName];
  };

  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.26em] text-[#a8895a]">
            Bust Preview
          </p>
          <p className="mt-1 text-xs text-[#8d7f6a]">Placeholder likeness ? updates live</p>
        </div>
        <span
          className="chip"
          style={{
            borderColor: `${frame}77`,
            backgroundColor: `${frame}18`,
            color: frame,
          }}
        >
          {raceData.name}
        </span>
      </div>

      <CharacterPortrait race={race} appearance={appearance} name={name} />

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-sm border border-line/60 bg-[#0d1118]/60 px-3 py-2">
          <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#8d7f6a]">Hair</p>
          <p className="mt-1 text-[#e8dcc5]">{labelFor("hairStyle")}</p>
        </div>
        <div className="rounded-sm border border-line/60 bg-[#0d1118]/60 px-3 py-2">
          <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#8d7f6a]">Skin</p>
          <p className="mt-1 text-[#e8dcc5]">{labelFor("skinTone")}</p>
        </div>
        <div className="rounded-sm border border-line/60 bg-[#0d1118]/60 px-3 py-2">
          <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#8d7f6a]">Rune</p>
          <p className="mt-1 text-[#e8dcc5]">{labelFor("runePattern")} ? {labelFor("runeColor")}</p>
        </div>
        <div className="rounded-sm border border-line/60 bg-[#0d1118]/60 px-3 py-2">
          <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#8d7f6a]">Marks</p>
          <p className="mt-1 text-[#e8dcc5]">{labelFor("boneGrowths")} ? {labelFor("scars")}</p>
        </div>
      </div>
    </div>
  );
}

export function CharacterPortrait({
  race,
  appearance,
  name,
  showAppearanceSummary = true,
}: {
  race: RaceKey;
  appearance: AppearanceValues;
  name: string;
  showAppearanceSummary?: boolean;
}) {
  const isValkor = race === "VALKOR";
  const skin = pick(SKIN_COLORS, appearance.skinTone, "#8f9798");
  const eye = pick(EYE_COLORS, appearance.eyeColor, "#9dd8ff");
  const rune = pick(RUNE_COLORS, appearance.runeColor, "#82caff");
  const hair = isValkor ? "#20242b" : "#21191d";
  const hairHighlight = isValkor ? "#8e9aa8" : "#9c7c8a";
  const fleshShadow = isValkor ? "#5c6972" : "#5a4c50";
  const cloak = isValkor ? "#1d2b38" : "#2b1e28";
  const frame = isValkor ? "#6aa8d8" : "#a06ec4";

  const fields = getAppearanceFields(race);
  const labelFor = (fieldName: keyof AppearanceValues) => {
    const field = fields.find((item) => item.name === fieldName);
    const option = field?.options.find((item) => item.key === appearance[fieldName]);
    return option?.label ?? appearance[fieldName];
  };

  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm border border-line/80 bg-[#0b0f16]">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_20%,rgba(160,120,70,0.12),transparent_70%),radial-gradient(ellipse_60%_45%_at_50%_95%,rgba(0,0,0,0.85),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent"
      />

      <svg
        viewBox="0 0 320 380"
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`Placeholder likeness for ${name || "an unnamed wanderer"}`}
      >
        <defs>
          <radialGradient id="portraitMist" cx="50%" cy="28%" r="60%">
            <stop offset="0%" stopColor={isValkor ? "#435b70" : "#5a3f55"} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0b0f16" stopOpacity="0" />
          </radialGradient>
          <filter id="portraitRuneGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="portraitClip">
            <rect x="0" y="0" width="320" height="380" />
          </clipPath>
        </defs>

        <g clipPath="url(#portraitClip)">
          <rect x="0" y="0" width="320" height="380" fill="url(#portraitMist)" />

          <path
            d="M56 380 C68 318 103 286 137 276 L183 276 C217 286 252 318 264 380 Z"
            fill={cloak}
            stroke="#2b3540"
            strokeWidth="2"
          />
          <path d="M137 276 C145 292 175 292 183 276 L178 314 L142 314 Z" fill={skin} />
          <path d="M137 276 C145 292 175 292 183 276" stroke={fleshShadow} strokeWidth="2" fill="none" opacity="0.6" />

          <path d={headPath(appearance.headShape)} fill={skin} stroke={fleshShadow} strokeWidth="2.5" />
          <path d="M118 170 L146 170 M174 170 L202 170" stroke={fleshShadow} strokeWidth="2" strokeLinecap="round" opacity="0.7" />

          <ellipse cx="138" cy="180" rx="10" ry="5.5" fill={eye} filter="url(#portraitRuneGlow)" />
          <ellipse cx="182" cy="180" rx="10" ry="5.5" fill={eye} filter="url(#portraitRuneGlow)" />
          <circle cx="138" cy="180" r="2" fill="#11151b" />
          <circle cx="182" cy="180" r="2" fill="#11151b" />
          <path d="M154 188 L160 210 L166 210" stroke={fleshShadow} strokeWidth="1.5" fill="none" opacity="0.7" />
          <path d="M147 230 C154 235 166 235 173 230" stroke="#4b3b38" strokeWidth="2" fill="none" strokeLinecap="round" />

          {renderScars(appearance.scars)}
          {renderRunes(appearance.runePattern, rune, "portraitRuneGlow")}
          {renderFacialHair(appearance.facialHair, isValkor ? "#30343a" : "#33262b")}
          {renderBoneGrowths(appearance.boneGrowths, isValkor ? "#c3c8cc" : "#c2b8ad")}
          {renderHair(appearance.hairStyle, hair, hairHighlight)}

          <path d="M96 118 C112 76 208 76 224 118" stroke={frame} strokeWidth="1" fill="none" opacity="0.35" />
          <path d="M88 380 C96 330 118 300 142 286 M232 380 C224 330 202 300 178 286" stroke={frame} strokeWidth="1" fill="none" opacity="0.25" />
        </g>
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-4 pb-4 pt-12 text-center">
        <p className="font-[family-name:var(--font-display)] text-lg tracking-wide text-[#f3e9d5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          {name.trim() || "Unnamed wanderer"}
        </p>
        {showAppearanceSummary ? (
          <p className="mt-1 text-[10px] uppercase tracking-[0.24em] text-[#b8ab96]">
            {getRace(race).name} ? {labelFor("headShape")} ? {labelFor("eyeColor")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
