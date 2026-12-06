"use client";

import { useId, useMemo, useState, type KeyboardEvent, type Ref } from "react";

import { searchStations, type Station } from "@/lib/renfe/station";

type StationFieldProps = {
  label: string;
  placeholder: string;
  stations: Station[];
  suggestedStations: Station[];
  value: Station | null;
  onChange: (station: Station | null) => void;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
  icon: "origin" | "destination";
  /** Leaves room for the swap button that overlaps the field on narrow screens. */
  reservesSwapSpace?: boolean;
};

function StationIcon({ kind }: { kind: "origin" | "destination" }) {
  if (kind === "origin") {
    return (
      <span aria-hidden="true" className="grid size-5 place-items-center">
        <span className="size-3 rounded-full border-[3px] border-brand-700" />
      </span>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-brand-700">
      <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
    </svg>
  );
}

export function StationField({
  label,
  placeholder,
  stations,
  suggestedStations,
  value,
  onChange,
  error,
  inputRef,
  icon,
  reservesSwapSpace = false,
}: StationFieldProps) {
  const id = useId();
  const listboxId = `${id}-listbox`;
  const errorId = `${id}-error`;
  const [query, setQuery] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const options = useMemo(() => {
    if (!query.trim()) return suggestedStations;
    return searchStations(stations, query);
  }, [query, stations, suggestedStations]);

  const isOpen = isEditing && options.length > 0;
  const showNoResults = isEditing && query.trim().length > 1 && options.length === 0;
  const inputValue = isEditing ? query : (value?.displayName ?? "");

  function select(station: Station) {
    onChange(station);
    setIsEditing(false);
    setQuery("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsEditing(true);
      setActiveIndex((index) => Math.min(index + 1, options.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      select(options[activeIndex]);
      return;
    }
    if (event.key === "Escape") {
      setIsEditing(false);
      setQuery("");
    }
  }

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className={`flex cursor-text items-center gap-3 rounded-2xl border bg-white py-3 pl-4 transition-colors ${reservesSwapSpace ? "pr-14 md:pr-4" : "pr-4"} focus-within:border-brand-700 focus-within:ring-3 focus-within:ring-focus/40 hover:border-brand-500 ${
          error ? "border-crimson" : "border-line-strong/60"
        }`}
      >
        <StationIcon kind={icon} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs font-medium text-ink-muted">{label}</span>
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={isOpen ? `${listboxId}-${activeIndex}` : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            placeholder={placeholder}
            value={inputValue}
            onFocus={(event) => {
              setIsEditing(true);
              setActiveIndex(0);
              event.currentTarget.select();
            }}
            onBlur={() => {
              setIsEditing(false);
              setQuery("");
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
              if (value) onChange(null);
            }}
            onKeyDown={handleKeyDown}
            className="w-full truncate bg-transparent text-base font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink-muted"
          />
        </span>
      </label>

      {error && (
        <p id={errorId} className="mt-1 px-2 text-sm font-medium text-crimson">
          {error}
        </p>
      )}

      <ul
        id={listboxId}
        role="listbox"
        aria-label={label}
        hidden={!isOpen}
        className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-xl"
      >
        {!query.trim() && (
          <li role="presentation" className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Destinos populares
          </li>
        )}
        {options.map((station, index) => (
          <li
            key={station.key}
            id={`${listboxId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // Prevents the input blur from closing the list before the click selects the option.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(station)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${
              index === activeIndex ? "bg-brand-50 text-brand-800" : "text-ink"
            }`}
          >
            <span className="truncate font-medium">{station.displayName}</span>
            {station.isCityGroup && (
              <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">
                Todas las estaciones
              </span>
            )}
          </li>
        ))}
      </ul>

      {showNoResults && (
        <p
          role="status"
          className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft shadow-xl"
        >
          No encontramos ninguna estación con «{query}».
        </p>
      )}
    </div>
  );
}
