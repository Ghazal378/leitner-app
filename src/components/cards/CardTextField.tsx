import { useId } from "react";

interface CardTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  help?: string;
  rows?: number;
  autoFocus?: boolean;
  required?: boolean;
}

export function CardTextField({ label, value, onChange, error, help, rows = 3, autoFocus, required = true }: CardTextFieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [help ? helpId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;

  return (
    <div className="card-form-field">
      <label htmlFor={id}>{label}</label>
      {help && <p className="secondary-text field-help" id={helpId}>{help}</p>}
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        dir="auto"
        autoFocus={autoFocus}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {error && <p className="field-error" id={errorId} role="alert">{error}</p>}
    </div>
  );
}
