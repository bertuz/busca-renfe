"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { addDays, formatDate, nextWeekday, startOfMonth, todayInSpain, type IsoDate } from "@/lib/dates";
import { NEW_SALES_SYSTEM_START_DATE } from "@/lib/renfe/config";
import {
  buildHandoffUrl,
  buildLegacyForm,
  DEFAULT_PREFERENCES,
  usesNewSalesSystem,
  validateSearch,
  type LegacyForm,
  type SearchErrors,
  type SearchRequest,
  type Travelers,
} from "@/lib/renfe/search-request";
import { DEFAULT_TRAVELERS, toShareParams, type SharedSearch } from "@/lib/renfe/shared-search";
import type { Station } from "@/lib/renfe/station";

import { Calendar, type DateTarget } from "./calendar";
import { countActiveOptions, OptionsPanel } from "./options-panel";
import { Popover } from "./popover";
import { forgetRoutes, rememberRoute, useRecentRoutes } from "./recent-searches";
import { StationField } from "./station-field";
import { TravelersField } from "./travelers-field";
import { usePriceCalendar } from "./use-price-calendar";

type SearchFormProps = {
  stations: Station[];
  initialSearch?: SharedSearch;
};

function submitLegacyForm({ action, fields }: LegacyForm) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.hidden = true;
  for (const [name, value] of fields) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
}



export function SearchForm({ stations, initialSearch }: SearchFormProps) {
  const [origin, setOrigin] = useState<Station | null>(initialSearch?.origin ?? null);
  const [destination, setDestination] = useState<Station | null>(initialSearch?.destination ?? null);
  const [isRoundTrip, setIsRoundTrip] = useState(initialSearch?.isRoundTrip ?? false);
  const [departureDate, setDepartureDate] = useState<IsoDate | null>(initialSearch?.departureDate ?? null);
  const [returnDate, setReturnDate] = useState<IsoDate | null>(initialSearch?.returnDate ?? null);
  const [travelers, setTravelers] = useState<Travelers>(initialSearch?.travelers ?? DEFAULT_TRAVELERS);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [departureFromHour, setDepartureFromHour] = useState(0);
  const [returnFromHour, setReturnFromHour] = useState(0);
  const [promoCode, setPromoCode] = useState("");
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dateTarget, setDateTarget] = useState<DateTarget | null>(null);
  const [visibleMonth, setVisibleMonth] = useState<IsoDate | null>(null);
  const [areOptionsOpen, setAreOptionsOpen] = useState(false);

  const originInputRef = useRef<HTMLInputElement>(null);
  const destinationInputRef = useRef<HTMLInputElement>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const datesAnchorRef = useRef<HTMLDivElement>(null);

  const recentRoutes = useRecentRoutes();
  const suggestedStations = useMemo(
    () => stations.filter((station) => station.isFeatured || station.priority <= 12).slice(0, 10),
    [stations],
  );

  const request: SearchRequest = {
    origin,
    destination,
    isRoundTrip,
    departureDate,
    returnDate: isRoundTrip ? returnDate : null,
    travelers,
    preferences,
    departureFromHour,
    returnFromHour,
    promoCode,
  };

  const visibleMonths = visibleMonth ? [visibleMonth.slice(0, 7), addDays(visibleMonth, 31).slice(0, 7)] : [];
  const { prices, isLoading: isLoadingPrices } = usePriceCalendar(origin?.code, destination?.code, visibleMonths);

  useEffect(() => {
    // Browsers restore this page from the back-forward cache after the Renfe redirect.
    const resetSubmitting = () => setIsSubmitting(false);
    window.addEventListener("pageshow", resetSubmitting);
    return () => window.removeEventListener("pageshow", resetSubmitting);
  }, []);

  const errors: SearchErrors = hasTriedSubmit ? validateSearch(request, todayInSpain()) : {};

  const closeCalendar = useCallback(() => setDateTarget(null), []);

  function openCalendar(target: DateTarget) {
    const today = todayInSpain();
    const focusDate = (target === "return" ? returnDate ?? departureDate : departureDate) ?? today;
    setVisibleMonth(startOfMonth(focusDate));
    setDateTarget(target);
  }

  function pickDate(date: IsoDate) {
    if (dateTarget === "return" && departureDate && date >= departureDate) {
      setReturnDate(date);
      closeCalendar();
      return;
    }

    setDepartureDate(date);
    if (returnDate && returnDate < date) setReturnDate(null);
    if (isRoundTrip) {
      setDateTarget("return");
      return;
    }
    closeCalendar();
  }

  function pickQuickDate(date: IsoDate) {
    setVisibleMonth(startOfMonth(date));
    pickDate(date);
  }

  function swapStations() {
    setOrigin(destination);
    setDestination(origin);
  }

  function selectTripType(roundTrip: boolean) {
    setIsRoundTrip(roundTrip);
    if (roundTrip && departureDate && !returnDate) openCalendar("return");
  }

  function focusFirstError(found: SearchErrors) {
    if (found.origin) return originInputRef.current?.focus();
    if (found.destination) return destinationInputRef.current?.focus();
    if (found.departureDate || found.returnDate) return dateButtonRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasTriedSubmit(true);

    const found = validateSearch(request, todayInSpain());
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }

    setIsSubmitting(true);
    rememberRoute({ originKey: request.origin!.key, destinationKey: request.destination!.key });
    window.history.replaceState(null, "", `?${toShareParams(request)}`);

    if (usesNewSalesSystem(request.departureDate!)) {
      window.location.assign(buildHandoffUrl(request));
      return;
    }
    submitLegacyForm(buildLegacyForm(request));
  }

  const recentRouteStations = recentRoutes
    .map((route) => ({
      origin: stations.find((station) => station.key === route.originKey),
      destination: stations.find((station) => station.key === route.destinationKey),
    }))
    .filter((route): route is { origin: Station; destination: Station } => Boolean(route.origin && route.destination));

  const activeOptions = countActiveOptions(preferences, departureFromHour, returnFromHour, promoCode);
  const isHandoff = departureDate !== null && usesNewSalesSystem(departureDate);
  const losesChoicesOnHandoff =
    isHandoff &&
    (activeOptions > 0 ||
      travelers.adults !== DEFAULT_TRAVELERS.adults ||
      travelers.children > 0 ||
      travelers.infants > 0);
  const today = dateTarget ? todayInSpain() : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-3xl bg-white p-4 shadow-xl shadow-brand-900/10 sm:p-6">
      <div role="radiogroup" aria-label="Tipo de viaje" className="mb-4 inline-flex rounded-full bg-surface p-1">
        {[
          { roundTrip: false, label: "Solo ida" },
          { roundTrip: true, label: "Ida y vuelta" },
        ].map(({ roundTrip, label }) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={isRoundTrip === roundTrip}
            onClick={() => selectTripType(roundTrip)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              isRoundTrip === roundTrip ? "bg-brand-800 text-white shadow" : "text-ink-soft hover:text-brand-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3">
        <div className="relative grid gap-2 md:grid-cols-2 md:gap-3">
          <StationField
            label="Origen"
            placeholder="¿Desde dónde sales?"
            icon="origin"
            reservesSwapSpace
            stations={stations}
            suggestedStations={suggestedStations}
            value={origin}
            onChange={setOrigin}
            error={errors.origin}
            inputRef={originInputRef}
          />
          <button
            type="button"
            onClick={swapStations}
            aria-label="Intercambiar origen y destino"
            title="Intercambiar origen y destino"
            className="absolute top-[2.6rem] right-4 z-10 grid size-9 place-items-center rounded-full border border-line bg-white text-brand-700 shadow-sm transition hover:rotate-180 hover:bg-brand-50 md:top-3.5 md:right-auto md:left-1/2 md:-translate-x-1/2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 rotate-90 fill-none stroke-current stroke-2 md:rotate-0">
              <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <StationField
            label="Destino"
            placeholder="¿A dónde vas?"
            icon="destination"
            stations={stations}
            suggestedStations={suggestedStations}
            value={destination}
            onChange={setDestination}
            error={errors.destination}
            inputRef={destinationInputRef}
          />
        </div>

        <div className="relative grid gap-2 md:grid-cols-[3fr_2fr_auto] md:items-start md:gap-3">
          <div ref={datesAnchorRef}>
            <div
              className={`grid rounded-2xl border bg-white ${isRoundTrip ? "grid-cols-2 divide-x divide-line" : "grid-cols-1"} ${
                errors.departureDate || errors.returnDate
                  ? "border-crimson"
                  : dateTarget
                    ? "border-brand-700"
                    : "border-line-strong/60"
              }`}
            >
              <button
                ref={dateButtonRef}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={dateTarget === "departure"}
                onClick={() => openCalendar("departure")}
                className="flex items-center gap-3 rounded-l-2xl px-4 py-3 text-left hover:bg-brand-50/60"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-brand-700">
                  <path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm-2 8h14v10H5V10Z" />
                </svg>
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium text-ink-muted">Ida</span>
                  <span className={`truncate ${departureDate ? "font-semibold" : "text-ink-muted"}`}>
                    {departureDate ? formatDate(departureDate, { weekday: "short", day: "numeric", month: "short" }) : "Elige fecha"}
                  </span>
                </span>
              </button>
              {isRoundTrip && (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={dateTarget === "return"}
                  onClick={() => openCalendar(departureDate ? "return" : "departure")}
                  className="flex flex-col rounded-r-2xl px-4 py-3 text-left hover:bg-brand-50/60"
                >
                  <span className="text-xs font-medium text-ink-muted">Vuelta</span>
                  <span className={`truncate ${returnDate ? "font-semibold" : "text-ink-muted"}`}>
                    {returnDate ? formatDate(returnDate, { weekday: "short", day: "numeric", month: "short" }) : "Elige fecha"}
                  </span>
                </button>
              )}
            </div>
            {(errors.departureDate || errors.returnDate) && (
              <p className="mt-1 px-2 text-sm font-medium text-crimson">{errors.departureDate ?? errors.returnDate}</p>
            )}
          </div>

          <TravelersField value={travelers} onChange={setTravelers} error={errors.travelers} />

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-[4.125rem] items-center justify-center gap-2 rounded-2xl bg-brand-800 px-8 text-lg font-semibold text-white shadow-lg shadow-brand-800/30 transition-colors hover:bg-brand-900 disabled:cursor-wait disabled:opacity-80"
          >
            {isSubmitting ? (
              <>
                <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                Abriendo Renfe…
              </>
            ) : (
              <>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-[2.5]">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                </svg>
                {isHandoff ? "Continuar en Renfe" : "Buscar"}
              </>
            )}
          </button>

          {today && visibleMonth && dateTarget && (
            <Popover
              open
              onClose={closeCalendar}
              anchorRef={datesAnchorRef}
              title={dateTarget === "departure" ? "Fecha de ida" : "Fecha de vuelta"}
              className="md:left-0 md:w-[44rem]"
            >
              <p className="mb-3 text-sm font-semibold text-brand-800">
                {dateTarget === "departure" ? "Elige el día de ida" : "Elige el día de vuelta"}
              </p>
              {dateTarget === "departure" && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {[
                    { label: "Hoy", date: today },
                    { label: "Mañana", date: addDays(today, 1) },
                    { label: "Este viernes", date: nextWeekday(addDays(today, 1), 4) },
                    { label: "Este domingo", date: nextWeekday(addDays(today, 1), 6) },
                  ].map(({ label, date }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => pickQuickDate(date)}
                      className="rounded-full border border-line-strong/60 px-3 py-1.5 text-sm font-medium hover:border-brand-700 hover:bg-brand-50"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <Calendar
                key={dateTarget}
                today={today}
                departureDate={departureDate}
                returnDate={isRoundTrip ? returnDate : null}
                target={dateTarget}
                prices={dateTarget === "departure" ? prices : {}}
                isLoadingPrices={isLoadingPrices}
                hasRoute={Boolean(origin && destination)}
                onPick={pickDate}
                visibleMonth={visibleMonth}
                onVisibleMonthChange={setVisibleMonth}
              />
            </Popover>
          )}
        </div>

      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <button
          type="button"
          aria-expanded={areOptionsOpen}
          aria-controls="search-options"
          onClick={() => setAreOptionsOpen((open) => !open)}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-brand-800 hover:bg-brand-50"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-2">
            <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" strokeLinecap="round" />
            <circle cx="16" cy="6" r="2" />
            <circle cx="10" cy="12" r="2" />
            <circle cx="18" cy="18" r="2" />
          </svg>
          Más opciones
          {activeOptions > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-brand-700 text-xs text-white">{activeOptions}</span>
          )}
          <span aria-hidden="true" className={`transition-transform ${areOptionsOpen ? "rotate-180" : ""}`}>
            ▾
          </span>
        </button>
        <p className="text-xs text-ink-muted">Eliges tren y pagas en renfe.com</p>
      </div>

      {losesChoicesOnHandoff && (
        <p role="status" className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
          Para viajes desde el {formatDate(NEW_SALES_SYSTEM_START_DATE, { day: "numeric", month: "long" })}, Renfe
          solo recibe la ruta y las fechas. En renfe.com tendrás que añadir otra vez los viajeros y las opciones.
        </p>
      )}

      <div id="search-options" hidden={!areOptionsOpen} className="pt-4">
        <OptionsPanel
          preferences={preferences}
          onPreferencesChange={setPreferences}
          departureFromHour={departureFromHour}
          onDepartureFromHourChange={setDepartureFromHour}
          returnFromHour={returnFromHour}
          onReturnFromHourChange={setReturnFromHour}
          isRoundTrip={isRoundTrip}
          promoCode={promoCode}
          onPromoCodeChange={setPromoCode}
        />
      </div>

      {recentRouteStations.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="text-sm font-semibold text-ink-soft">Búsquedas recientes:</span>
          {recentRouteStations.map((route) => (
            <button
              key={`${route.origin.key}-${route.destination.key}`}
              type="button"
              onClick={() => {
                setOrigin(route.origin);
                setDestination(route.destination);
                openCalendar("departure");
              }}
              className="rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-brand-50 hover:text-brand-800"
            >
              {route.origin.displayName} → {route.destination.displayName}
            </button>
          ))}
          <button type="button" onClick={forgetRoutes} className="text-xs text-ink-muted underline hover:text-brand-800">
            Borrar
          </button>
        </div>
      )}
    </form>
  );
}
