"use client";

type StepperProps = {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
};

export function Stepper({ label, description, value, min, max, onChange, formatValue = String }: StepperProps) {
  const buttonClass =
    "grid size-10 place-items-center rounded-full border-2 border-brand-600 text-lg font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:border-line disabled:text-ink-muted/40 disabled:hover:bg-transparent";

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="font-semibold">{label}</p>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Quitar: ${label}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={buttonClass}
        >
          −
        </button>
        <output aria-live="polite" aria-label={label} className="min-w-12 text-center text-lg font-semibold tabular-nums">
          {formatValue(value)}
        </output>
        <button
          type="button"
          aria-label={`Añadir: ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={buttonClass}
        >
          +
        </button>
      </div>
    </div>
  );
}
