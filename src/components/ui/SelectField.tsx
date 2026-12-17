"use client";

import type { AppearanceOption } from "@/lib/appearance";

type SelectFieldProps = {
  label: string;
  name: string;
  value: string;
  options: AppearanceOption[];
  onChange: (value: string) => void;
};

export function SelectField({ label, name, value, options, onChange }: SelectFieldProps) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select
        className="field"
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
  );
}
