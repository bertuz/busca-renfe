"use client";

import type { TravelPreferences } from "@/lib/renfe/search-request";

import { Stepper } from "./stepper";

type OptionsPanelProps = {
  preferences: TravelPreferences;
  onPreferencesChange: (preferences: TravelPreferences) => void;
  departureFromHour: number;
  onDepartureFromHourChange: (hour: number) => void;
  returnFromHour: number;
  onReturnFromHourChange: (hour: number) => void;
  isRoundTrip: boolean;
  promoCode: string;
  onPromoCodeChange: (code: string) => void;
};

const PREFERENCE_LABELS: { key: keyof TravelPreferences; label: string; group: "trip" | "access" }[] = [
  { key: "directOnly", label: "Solo trenes directos, sin transbordo", group: "trip" },
  { key: "withDog", label: "Plaza para perro de 10 a 40 kg", group: "trip" },
  { key: "withBike", label: "Plaza para bicicleta sin plegar", group: "trip" },
  { key: "wheelchairSpace", label: "Plaza H para silla de ruedas", group: "access" },
  { key: "assistance", label: "Necesito asistencia (Atendo)", group: "access" },
];

function formatHour(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function countActiveOptions(
  preferences: TravelPreferences,
  departureFromHour: number,
  returnFromHour: number,
  promoCode: string,
): number {
  const activePreferences = Object.values(preferences).filter(Boolean).length;
  return activePreferences + Number(departureFromHour > 0) + Number(returnFromHour > 0) + Number(promoCode.trim() !== "");
}

export function OptionsPanel({
  preferences,
  onPreferencesChange,
  departureFromHour,
  onDepartureFromHourChange,
  returnFromHour,
  onReturnFromHourChange,
  isRoundTrip,
  promoCode,
  onPromoCodeChange,
}: OptionsPanelProps) {
  function renderGroup(group: "trip" | "access", title: string) {
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink-soft">{title}</legend>
        <div className="flex flex-wrap gap-2">
          {PREFERENCE_LABELS.filter((item) => item.group === group).map(({ key, label }) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line-strong/60 bg-white px-3 py-2 text-sm transition-colors has-checked:border-brand-700 has-checked:bg-brand-50 has-checked:text-brand-800 has-focus-visible:outline-3 has-focus-visible:outline-focus"
            >
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={(event) => onPreferencesChange({ ...preferences, [key]: event.target.checked })}
                className="size-4 accent-brand-700"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-4">
        {renderGroup("trip", "Preferencias de viaje")}
        {renderGroup("access", "Viaje accesible")}
      </div>
      <div className="space-y-2">
        <fieldset>
          <legend className="text-sm font-semibold text-ink-soft">Salir a partir de</legend>
          <div className="divide-y divide-line">
            <Stepper
              label="Ida"
              value={departureFromHour}
              min={0}
              max={23}
              onChange={onDepartureFromHourChange}
              formatValue={formatHour}
            />
            {isRoundTrip && (
              <Stepper
                label="Vuelta"
                value={returnFromHour}
                min={0}
                max={23}
                onChange={onReturnFromHourChange}
                formatValue={formatHour}
              />
            )}
          </div>
        </fieldset>
        <label className="block">
          <span className="text-sm font-semibold text-ink-soft">Código promocional</span>
          <input
            type="text"
            value={promoCode}
            onChange={(event) => onPromoCodeChange(event.target.value.toUpperCase())}
            autoComplete="off"
            spellCheck={false}
            placeholder="Opcional"
            className="mt-1 w-full rounded-xl border border-line-strong/60 bg-white px-3 py-2.5 font-semibold uppercase tracking-wide outline-none placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:border-brand-700"
          />
        </label>
      </div>
    </div>
  );
}
