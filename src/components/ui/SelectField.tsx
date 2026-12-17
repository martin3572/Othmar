"use client";

import type { AppearanceOption } from "@/lib/appearance";

type SelectFieldProps = {
  label: string;
  name: string;
  value: string;
  options: AppearanceOption[];
  onChange: (value: string) => void;
};

const arrowClass =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-line/80 bg-[#0d1118]/80 font-[family-name:var(--font-display)] text-lg text-[#c9b896] transition-colors hover:border-bronze/60 hover:bg-bronze/10 hover:text-[#f0d9a8] focus:outline-none focus-visible:ring-2 focus-visible:ring-bronze/60";

export function SelectField({ label, name, value, options, onChange }: SelectFieldProps) {
  const currentIndex = Math.max(
    0,
    options.findIndex((option) => option.key === value),
  );

  const step = (direction: -1 | 1) => {
    const nextIndex = (currentIndex + direction + options.length) % options.length;
    onChange(options[nextIndex].key);
  };

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          className={arrowClass}
          onClick={() => step(-1)}
          aria-label={`Previous ${label}`}
        >
          ‹
        </button>

        <label className="min-w-0 flex-1">
          <span className="sr-only">{label}</span>
          <select
            className="field h-9 text-center"
            name={name}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            {options.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={arrowClass}
          onClick={() => step(1)}
          aria-label={`Next ${label}`}
        >
          ›
        </button>
      </div>
    </div>
  );
}
