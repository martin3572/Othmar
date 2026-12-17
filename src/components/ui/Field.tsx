type FieldProps = {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  defaultValue?: string;
};

export function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
  minLength,
  defaultValue,
}: FieldProps) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        className="field"
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        defaultValue={defaultValue}
        autoComplete={type === "password" ? "current-password" : "username"}
      />
    </label>
  );
}
