import { useState } from "react";

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange(value: string): void;
  autoComplete: string;
  placeholder?: string;
  disabled?: boolean;
}

export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  disabled
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <span className="field__control field__control--password">
        <input
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
        />
        <button
          className="password-toggle"
          type="button"
          aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? "Gizle" : "Göster"}
        </button>
      </span>
    </label>
  );
}
