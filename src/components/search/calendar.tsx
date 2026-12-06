"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import {
  addDays,
  addMonths,
  formatDate,
  monthGrid,
  startOfMonth,
  type IsoDate,
} from "@/lib/dates";
import { MAX_BOOKING_MONTHS, NEW_SALES_SYSTEM_START_DATE } from "@/lib/renfe/config";

import type { PricesByDate } from "./use-price-calendar";

export type DateTarget = "departure" | "return";

type CalendarProps = {
  today: IsoDate;
  departureDate: IsoDate | null;
  returnDate: IsoDate | null;
  target: DateTarget;
  prices: PricesByDate;
  isLoadingPrices: boolean;
  hasRoute: boolean;
  onPick: (date: IsoDate) => void;
  visibleMonth: IsoDate;
  onVisibleMonthChange: (month: IsoDate) => void;
};

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const KEY_OFFSETS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

function monthTitle(month: IsoDate): string {
  const title = formatDate(month, { month: "long", year: "numeric" });
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function cheapThreshold(prices: PricesByDate): number | null {
  const values = Object.values(prices).filter((price): price is number => price !== null);
  if (values.length === 0) return null;
  return Math.min(...values) * 1.1;
}

export function Calendar({
  today,
  departureDate,
  returnDate,
  target,
  prices,
  isLoadingPrices,
  hasRoute,
  onPick,
  visibleMonth,
  onVisibleMonthChange,
}: CalendarProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const lastBookableDate = addMonths(today, MAX_BOOKING_MONTHS);
  const firstMonth = startOfMonth(today);
  const lastMonth = startOfMonth(lastBookableDate);
  const months = [visibleMonth, addMonths(visibleMonth, 1)];
  const cheapLimit = cheapThreshold(prices);
  const minSelectable = target === "return" && departureDate ? departureDate : today;
  const [focusedDate, setFocusedDate] = useState<IsoDate>(
    (target === "return" ? returnDate ?? departureDate : departureDate) ?? today,
  );

  function isDisabled(date: IsoDate) {
    return date < today || date > lastBookableDate;
  }

  function moveFocus(date: IsoDate) {
    if (date < today || date > lastBookableDate) return;
    setFocusedDate(date);
    if (date < visibleMonth) onVisibleMonthChange(startOfMonth(date));
    if (date >= addMonths(visibleMonth, 2)) onVisibleMonthChange(addMonths(startOfMonth(date), -1));
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus();
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: IsoDate) {
    const offset = KEY_OFFSETS[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    moveFocus(addDays(date, offset));
  }

  return (
    <div ref={gridRef}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={visibleMonth <= firstMonth}
          onClick={() => onVisibleMonthChange(addMonths(visibleMonth, -1))}
          className="grid size-10 place-items-center rounded-full text-brand-800 hover:bg-brand-50 disabled:opacity-30"
        >
          ‹
        </button>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {!hasRoute && "Elige origen y destino para ver precios"}
          {hasRoute && isLoadingPrices && "Cargando precios…"}
          {hasRoute && !isLoadingPrices && cheapLimit === null && "Sin precios para esta ruta"}
          {hasRoute && !isLoadingPrices && cheapLimit !== null && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-eco" aria-hidden="true" /> Días más baratos
            </span>
          )}
        </p>
        <button
          type="button"
          aria-label="Mes siguiente"
          disabled={addMonths(visibleMonth, 1) >= lastMonth}
          onClick={() => onVisibleMonthChange(addMonths(visibleMonth, 1))}
          className="grid size-10 place-items-center rounded-full text-brand-800 hover:bg-brand-50 disabled:opacity-30"
        >
          ›
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {months.map((month, monthIndex) => (
          <div key={month} className={monthIndex === 1 ? "hidden md:block" : undefined}>
            <h3 className="mb-2 text-center font-semibold">{monthTitle(month)}</h3>
            <div role="group" aria-label={monthTitle(month)}>
              <div aria-hidden="true" className="grid grid-cols-7 text-center text-xs font-semibold text-ink-muted">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday} className="py-1">
                    {weekday}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1">
                {monthGrid(month).map((date, index) => {
                  if (!date) return <span key={`blank-${index}`} />;

                  const disabled = isDisabled(date);
                  const isDeparture = date === departureDate;
                  const isReturn = date === returnDate;
                  const isEdge = isDeparture || isReturn;
                  const isInRange =
                    Boolean(departureDate && returnDate) && date > departureDate! && date < returnDate!;
                  const price = prices[date];
                  const isCheap = price != null && cheapLimit !== null && price <= cheapLimit;
                  const isBeforeMin = date < minSelectable;

                  return (
                    <span key={date} className={isInRange ? "bg-brand-50" : undefined}>
                      <button
                        type="button"
                        data-date={date}
                        disabled={disabled}
                        tabIndex={date === focusedDate ? 0 : -1}
                        aria-pressed={isEdge}
                        aria-label={`${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}${
                          price != null ? `, desde ${price} euros` : ""
                        }${date === today ? ", hoy" : ""}`}
                        onClick={() => onPick(date)}
                        onFocus={() => setFocusedDate(date)}
                        onKeyDown={(event) => handleKeyDown(event, date)}
                        className={`flex h-12 w-full flex-col items-center justify-center rounded-xl text-sm transition-colors disabled:cursor-not-allowed disabled:text-ink-muted/40 ${
                          isEdge
                            ? "bg-brand-800 font-semibold text-white"
                            : isBeforeMin
                              ? "text-ink-muted hover:bg-brand-50"
                              : "hover:bg-brand-100"
                        } ${date === today && !isEdge ? "ring-1 ring-brand-500 ring-inset" : ""}`}
                      >
                        <span>{Number(date.slice(8))}</span>
                        {price != null && !disabled && (
                          <span
                            className={`text-[0.7rem] leading-none ${
                              isEdge ? "text-white/85" : isCheap ? "font-semibold text-eco" : "text-ink-muted"
                            }`}
                          >
                            {price}€
                          </span>
                        )}
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {departureDate && departureDate >= NEW_SALES_SYSTEM_START_DATE && (
        <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
          Desde el {formatDate(NEW_SALES_SYSTEM_START_DATE, { day: "numeric", month: "long" })} Renfe vende con
          un sistema nuevo. Te llevaremos a renfe.com con la búsqueda ya rellenada; allí solo tienes que pulsar
          «Buscar billetes».
        </p>
      )}
    </div>
  );
}
