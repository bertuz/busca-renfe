import { isIsoDate, type IsoDate } from "../dates";
import { MAX_TRAVELERS } from "./config";
import type { SearchRequest, Travelers } from "./search-request";
import { findStationByCode, type Station } from "./station";

export type SharedSearch = Pick<
  SearchRequest,
  "origin" | "destination" | "isRoundTrip" | "departureDate" | "returnDate" | "travelers"
>;

type ReadableParams = Pick<URLSearchParams, "get" | "has">;

export const DEFAULT_TRAVELERS: Travelers = { adults: 1, children: 0, infants: 0 };

function readCount(params: ReadableParams, name: string, fallback: number): number {
  if (!params.has(name)) return fallback;
  const value = Number(params.get(name));
  return Number.isInteger(value) && value >= 0 && value <= MAX_TRAVELERS ? value : fallback;
}

/** Reads a search from a share link such as ?origen=60000&destino=71801&ida=2026-12-20. */
export function readSharedSearch(params: ReadableParams, stations: Station[], today: IsoDate): SharedSearch {
  const departure = params.get("ida");
  const departureDate = isIsoDate(departure) && departure >= today ? departure : null;
  const requestedReturn = params.get("vuelta");
  const returnDate =
    departureDate && isIsoDate(requestedReturn) && requestedReturn >= departureDate ? requestedReturn : null;

  return {
    origin: findStationByCode(stations, params.get("origen")) ?? null,
    destination: findStationByCode(stations, params.get("destino")) ?? null,
    isRoundTrip: returnDate !== null,
    departureDate,
    returnDate,
    travelers: {
      adults: readCount(params, "adultos", DEFAULT_TRAVELERS.adults),
      children: readCount(params, "ninos", DEFAULT_TRAVELERS.children),
      infants: readCount(params, "bebes", DEFAULT_TRAVELERS.infants),
    },
  };
}

export function toShareParams(search: SharedSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (search.origin) params.set("origen", search.origin.code);
  if (search.destination) params.set("destino", search.destination.code);
  if (search.departureDate) params.set("ida", search.departureDate);
  if (search.isRoundTrip && search.returnDate) params.set("vuelta", search.returnDate);
  if (search.travelers.adults !== DEFAULT_TRAVELERS.adults) params.set("adultos", String(search.travelers.adults));
  if (search.travelers.children) params.set("ninos", String(search.travelers.children));
  if (search.travelers.infants) params.set("bebes", String(search.travelers.infants));
  return params;
}
