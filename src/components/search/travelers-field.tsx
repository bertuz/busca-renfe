"use client";

import { useCallback, useRef, useState } from "react";

import { MAX_TRAVELERS } from "@/lib/renfe/config";
import { totalTravelers, type Travelers } from "@/lib/renfe/search-request";

import { Popover } from "./popover";
import { Stepper } from "./stepper";

type TravelersFieldProps = {
  value: Travelers;
  onChange: (travelers: Travelers) => void;
  error?: string;
};

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function summarizeTravelers({ adults, children, infants }: Travelers): string {
  const parts = [plural(adults, "adulto", "adultos")];
  if (children > 0) parts.push(plural(children, "niño", "niños"));
  if (infants > 0) parts.push(plural(infants, "bebé", "bebés"));
  return parts.join(", ");
}

export function TravelersField({ value, onChange, error }: TravelersFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setIsOpen(false), []);
  const seatsLeft = MAX_TRAVELERS - totalTravelers(value);

  function update(patch: Partial<Travelers>) {
    const next = { ...value, ...patch };
    onChange({ ...next, infants: Math.min(next.infants, next.adults) });
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left transition-colors hover:border-brand-500 ${
          error ? "border-crimson" : isOpen ? "border-brand-700" : "border-line-strong/60"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-brand-700">
          <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.42 0-8 2.24-8 5v2h16v-2c0-2.76-3.58-5-8-5Z" />
        </svg>
        <span className="flex min-w-0 flex-col">
          <span className="text-xs font-medium text-ink-muted">Viajeros</span>
          <span className="truncate font-semibold">{summarizeTravelers(value)}</span>
        </span>
      </button>
      {error && <p className="mt-1 px-2 text-sm font-medium text-crimson">{error}</p>}

      <Popover open={isOpen} onClose={close} anchorRef={buttonRef} title="¿Quién viaja?" className="md:right-0 md:w-96">
        <div className="divide-y divide-line">
          <Stepper
            label="Adultos"
            description="Mayores de 14 años"
            value={value.adults}
            min={value.children > 0 ? 0 : 1}
            max={value.adults + seatsLeft}
            onChange={(adults) => update({ adults })}
          />
          <Stepper
            label="Niños"
            description="De 3 a 14 años"
            value={value.children}
            min={value.adults > 0 ? 0 : 1}
            max={value.children + seatsLeft}
            onChange={(children) => update({ children })}
          />
          <Stepper
            label="Bebés"
            description="Menores de 3 años, sin asiento propio"
            value={value.infants}
            min={0}
            max={value.adults}
            onChange={(infants) => update({ infants })}
          />
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Máximo {MAX_TRAVELERS} viajeros con asiento por compra. Cada bebé viaja en brazos de un adulto.
        </p>
        <button
          type="button"
          onClick={close}
          className="mt-4 hidden w-full rounded-full bg-brand-800 py-3 font-semibold text-white hover:bg-brand-900 md:block"
        >
          Aplicar
        </button>
      </Popover>
    </div>
  );
}
